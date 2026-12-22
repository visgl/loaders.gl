// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {I3SNodePageLoaderWithParser} from '../../i3s-node-page-loader-with-parser';
import {normalizeTileNonUrlData} from '../parsers/parse-i3s';
import {
  getUrlWithSearchParams,
  getUrlWithToken,
  generateTilesetAttributeUrls
} from '../utils/url-utils';
import type {FetchLike, LoaderContext, LoaderOptions} from '@loaders.gl/core/loader-utils';
import {getAuthenticatedFetch} from '@loaders.gl/core/loader-utils';
import {
  LodSelection,
  NodePage,
  NodeInPage,
  Obb,
  MeshMaterial,
  I3SMaterialDefinition,
  I3STextureFormat,
  MeshGeometry,
  I3STileHeader,
  SceneLayer3D,
  I3STextureResource,
  I3SMaterialTexture,
  I3SPointRenderer,
  I3SPointSymbol
} from '../../types';

const BROWSER_PREFIXES = ['', 'WEBKIT_', 'MOZ_'];
const WEBGL_EXTENSIONS: Record<string, string> = {
  /* eslint-disable camelcase */
  WEBGL_compressed_texture_s3tc: 'dxt',
  WEBGL_compressed_texture_s3tc_srgb: 'dxt-srgb',
  WEBGL_compressed_texture_etc1: 'etc1',
  WEBGL_compressed_texture_etc: 'etc2',
  WEBGL_compressed_texture_pvrtc: 'pvrtc',
  WEBGL_compressed_texture_atc: 'atc',
  WEBGL_compressed_texture_astc: 'astc',
  EXT_texture_compression_rgtc: 'rgtc'
  /* eslint-enable camelcase */
};

/**
 * Compressed texture formats that the browser supports, probed once per page
 * (once a WebGL context could be created).
 * Each probe creates a WebGL context; browsers cap them and drop the oldest,
 * which can be the application's own map or deck.gl context.
 */
let supportedGPUTextureFormats: Set<string> | undefined;

/**
 * class I3SNodePagesTiles - loads nodePages and form i3s tiles from them
 */
export default class I3SNodePagesTiles {
  tileset: SceneLayer3D;
  nodePages: NodePage[] = [];
  pendingNodePages: {promise: Promise<NodePage>; status: 'Pending' | 'Done'}[] = [];
  nodesPerPage: number;
  options: LoaderOptions;
  lodSelectionMetricType?: string;
  textureDefinitionsSelectedFormats: ({format: I3STextureFormat; name: string} | null)[] = [];
  nodesInNodePages: number;
  url: string;
  private readonly fetchFunction: FetchLike;
  private textureLoaderOptions: {[key: string]: any} = {};

  /**
   * @constructs
   * Create a I3SNodePagesTiles instance.
   * @param tileset - i3s tileset header ('layers/0')
   * @param url - tileset url
   * @param options - i3s loader options
   * @param context - loader context carrying the authenticated fetch function
   */
  constructor(
    tileset: SceneLayer3D,
    url: string = '',
    options: LoaderOptions,
    context?: LoaderContext
  ) {
    this.tileset = {...tileset}; // spread the tileset to avoid circular reference
    this.url = url;
    const nodePageDefinition = tileset.nodePages || tileset.pointNodePages;
    this.nodesPerPage = nodePageDefinition?.nodesPerPage || 64;
    this.lodSelectionMetricType = nodePageDefinition?.lodSelectionMetricType;
    this.options = options;
    this.fetchFunction = context?.fetch || getAuthenticatedFetch(options);
    this.nodesInNodePages = 0;

    this.initSelectedFormatsForTextureDefinitions(tileset);
  }

  /**
   * Loads some nodePage and return a particular node from it
   * @param id - id of node through all node pages
   */
  async getNodeById(id: number): Promise<NodeInPage> {
    const pageIndex = Math.floor(id / this.nodesPerPage);
    if (!this.nodePages[pageIndex] && !this.pendingNodePages[pageIndex]) {
      const nodePageUrl = getUrlWithSearchParams(
        getUrlWithToken(
          `${this.url}/nodepages/${pageIndex}`,
          // @ts-expect-error this.options is not properly typed
          this.options.i3s?.token
        ),
        this.options.searchParams
      );
      this.pendingNodePages[pageIndex] = {
        status: 'Pending',
        promise: loadNodePage(nodePageUrl, this.fetchFunction)
      };
      this.nodePages[pageIndex] = await this.pendingNodePages[pageIndex].promise;
      this.nodesInNodePages += this.nodePages[pageIndex].nodes.length;
      this.pendingNodePages[pageIndex].status = 'Done';
    }
    if (this.pendingNodePages[pageIndex].status === 'Pending') {
      this.nodePages[pageIndex] = await this.pendingNodePages[pageIndex].promise;
    }
    const nodeIndex = id % this.nodesPerPage;
    return this.nodePages[pageIndex].nodes[nodeIndex];
  }

  /**
   * Forms tile header using node and tileset data
   * @param id - id of node through all node pages
   * @param signal - Stops scheduling further work. Pending page reads may be shared by other callers.
   */
  // eslint-disable-next-line complexity, max-statements
  async formTileFromNodePages(id: number, signal?: AbortSignal): Promise<I3STileHeader> {
    signal?.throwIfAborted();
    const node: NodeInPage = await this.getNodeById(id);
    signal?.throwIfAborted();
    const children: {id: string; obb: Obb}[] = [];
    const childNodesPromises: Promise<NodeInPage>[] = [];
    for (const child of node.children || []) {
      childNodesPromises.push(this.getNodeById(child));
    }

    const childNodes = await Promise.all(childNodesPromises);
    signal?.throwIfAborted();
    for (const childNode of childNodes) {
      children.push({
        id: childNode.index.toString(),
        obb: childNode.obb
      });
    }

    let contentUrl: string | undefined;
    let textureUrl: string | undefined;
    let textureUrls: I3STextureResource[] | undefined;
    let materialDefinition: I3SMaterialDefinition | undefined;
    let textureFormat: I3STextureFormat = 'jpg';
    let attributeUrls: string[] = [];
    let isDracoGeometry: boolean = false;
    const pointRenderer = getPointRenderer(this.tileset);
    const pointSymbol = getPointSymbol(pointRenderer);

    if (node && node.mesh) {
      // Get geometry resource URL and type (compressed / non-compressed)
      const {url, isDracoGeometry: isDracoGeometryResult} = (node.mesh.geometry &&
        this.getContentUrl(node.mesh.geometry)) || {isDracoGeometry: false};
      contentUrl = url;
      isDracoGeometry = isDracoGeometryResult;

      if (node.mesh.material) {
        const {
          textureData,
          textureResources,
          materialDefinition: nodeMaterialDefinition
        } = this.getInformationFromMaterial(node.mesh.material);
        materialDefinition = nodeMaterialDefinition;
        textureUrls = textureResources;
        textureFormat = textureData.format || textureFormat;
        if (textureData.name && node.mesh.material.resource !== undefined) {
          textureUrl = `${this.url}/nodes/${node.mesh.material.resource}/textures/${textureData.name}`;
        }
      }

      if (this.tileset.attributeStorageInfo) {
        attributeUrls = generateTilesetAttributeUrls(
          this.tileset,
          this.url,
          node.mesh.attribute.resource
        );
      }
    }

    const lodSelection = this.getLodSelection(node);

    return normalizeTileNonUrlData({
      ...node,
      id: id.toString(),
      lodSelection,
      obb: node.obb,
      contentUrl,
      textureUrl,
      textureUrls,
      attributeUrls,
      materialDefinition,
      layerType: this.tileset.layerType,
      pointRenderer,
      pointSymbol,
      textureFormat,
      textureLoaderOptions: this.textureLoaderOptions,
      children,
      isDracoGeometry
    });
  }

  /**
   * Forms url and type of geometry resource by nodepage's data and `geometryDefinitions` in the tileset
   * @param - data about the node's mesh from the nodepage
   * @returns -
   *   {string} url - url to the geometry resource
   *   {boolean} isDracoGeometry - whether the geometry resource contain DRACO compressed geometry
   */
  private getContentUrl(meshGeometryData: MeshGeometry) {
    let result: {url: string; isDracoGeometry: boolean} | null = null;
    const geometryDefinition = this.tileset.geometryDefinitions?.[meshGeometryData.definition];
    if (!geometryDefinition) {
      return null;
    }
    let geometryIndex = -1;
    // Try to find DRACO geometryDefinition of `useDracoGeometry` option is set
    const i3sOptions = this.options.i3s as Record<string, any> | undefined;
    if (i3sOptions && typeof i3sOptions === 'object' && i3sOptions.useDracoGeometry) {
      geometryIndex = geometryDefinition.geometryBuffers.findIndex(
        buffer => buffer.compressedAttributes && buffer.compressedAttributes.encoding === 'draco'
      );
    }
    // If DRACO geometry is not applicable try to select non-compressed geometry
    if (geometryIndex === -1) {
      geometryIndex = geometryDefinition.geometryBuffers.findIndex(
        buffer => !buffer.compressedAttributes
      );
    }
    // Point profile geometry is required to be Draco-compressed. More generally,
    // a compressed buffer remains a valid fallback when no raw representation exists.
    if (geometryIndex === -1) {
      geometryIndex = geometryDefinition.geometryBuffers.findIndex(
        buffer => buffer.compressedAttributes?.encoding === 'draco'
      );
    }
    if (geometryIndex !== -1) {
      const isDracoGeometry = Boolean(
        geometryDefinition.geometryBuffers[geometryIndex].compressedAttributes
      );
      result = {
        url: `${this.url}/nodes/${meshGeometryData.resource}/geometries/${geometryIndex}`,
        isDracoGeometry
      };
    }
    return result;
  }

  /**
   * Forms 1.6 compatible LOD selection object from a nodepage's node data
   * @param node - a node from nodepage
   * @returns- Array of LodSelection
   */
  private getLodSelection(node: NodeInPage): LodSelection[] {
    const lodSelection: LodSelection[] = [];
    if (this.lodSelectionMetricType === 'maxScreenThresholdSQ') {
      lodSelection.push({
        metricType: 'maxScreenThreshold',
        // @ts-ignore
        maxError: Math.sqrt(node.lodThreshold / (Math.PI * 0.25))
      });
    }
    lodSelection.push({
      metricType: this.lodSelectionMetricType,
      // @ts-ignore
      maxError: node.lodThreshold
    });
    return lodSelection;
  }

  /**
   * Returns information about texture and material from `materialDefinitions`
   * @param material - material data from nodepage
   * @returns - Couple {textureData, materialDefinition}
   * {string} textureData.name - path name of the texture
   * {string} textureData.format - format of the texture
   * materialDefinition - PBR-like material definition from `materialDefinitions`
   */
  private getInformationFromMaterial(material: MeshMaterial) {
    const informationFromMaterial: {
      textureData: {name: string | null; format?: I3STextureFormat};
      textureResources: I3STextureResource[];
      materialDefinition?: I3SMaterialDefinition;
    } = {textureData: {name: null}, textureResources: []};

    if (material) {
      const materialDefinition = this.tileset.materialDefinitions?.[material.definition];
      if (materialDefinition) {
        informationFromMaterial.materialDefinition = materialDefinition;
        const textureSetDefinitionIndex =
          materialDefinition?.pbrMetallicRoughness?.baseColorTexture?.textureSetDefinitionId;

        if (typeof textureSetDefinitionIndex === 'number') {
          informationFromMaterial.textureData =
            this.textureDefinitionsSelectedFormats[textureSetDefinitionIndex] ||
            informationFromMaterial.textureData;
        }
        informationFromMaterial.textureResources = this.getTextureResources(
          materialDefinition,
          material.resource
        );
      }
    }
    return informationFromMaterial;
  }

  /**
   * Build URLs for every texture set referenced by an I3S material.
   * @param materialDefinition - material with texture references
   * @param resource - node resource id containing the texture files
   * @returns selected texture resources
   */
  private getTextureResources(
    materialDefinition: I3SMaterialDefinition,
    resource?: number
  ): I3STextureResource[] {
    if (resource === undefined) {
      return [];
    }

    const textureReferences: (I3SMaterialTexture | undefined)[] = [
      materialDefinition.pbrMetallicRoughness?.baseColorTexture,
      materialDefinition.pbrMetallicRoughness?.metallicRoughnessTexture,
      materialDefinition.normalTexture,
      materialDefinition.occlusionTexture,
      materialDefinition.emissiveTexture
    ];
    const textureResources: I3STextureResource[] = [];
    const textureSetDefinitionIds = new Set<number>();

    for (const textureReference of textureReferences) {
      const textureSetDefinitionId = textureReference?.textureSetDefinitionId;
      if (
        typeof textureSetDefinitionId !== 'number' ||
        textureSetDefinitionIds.has(textureSetDefinitionId)
      ) {
        continue;
      }
      const textureData = this.textureDefinitionsSelectedFormats[textureSetDefinitionId];
      if (!textureData) {
        continue;
      }
      textureSetDefinitionIds.add(textureSetDefinitionId);
      textureResources.push({
        textureSetDefinitionId,
        textureUrl: `${this.url}/nodes/${resource}/textures/${textureData.name}`,
        textureFormat: textureData.format
      });
    }

    return textureResources;
  }

  /**
   * Sets preferable and supported format for each textureDefinition of the tileset
   * @param tileset - I3S layer data
   * @returns
   */
  private initSelectedFormatsForTextureDefinitions(tileset: SceneLayer3D): void {
    this.textureDefinitionsSelectedFormats = [];
    const possibleI3sFormats = this.getSupportedTextureFormats();
    const textureSetDefinitions = tileset.textureSetDefinitions || [];
    for (const textureSetDefinition of textureSetDefinitions) {
      const formats = (textureSetDefinition && textureSetDefinition.formats) || [];
      let selectedFormat: {name: string; format: I3STextureFormat} | null = null;
      for (const i3sFormat of possibleI3sFormats) {
        const format = formats.find(value => value.format === i3sFormat);
        if (format) {
          selectedFormat = format;
          break;
        }
      }
      // For I3S 1.8 need to define basis target format to decode
      if (selectedFormat && selectedFormat.format === 'ktx2') {
        this.textureLoaderOptions.basis = {
          containerFormat: 'ktx2'
        };
      }

      this.textureDefinitionsSelectedFormats.push(selectedFormat);
    }
  }

  /**
   * Returns the array of supported texture format
   * @returns list of format strings
   */
  private getSupportedTextureFormats(): I3STextureFormat[] {
    const formats: I3STextureFormat[] = [];
    const i3sOptions = this.options.i3s as Record<string, any> | undefined;
    if (!i3sOptions || i3sOptions.useCompressedTextures) {
      // I3S 1.7 selection
      const supportedCompressedFormats = getSupportedGPUTextureFormats();
      // List of possible in i3s formats:
      // https://github.com/Esri/i3s-spec/blob/master/docs/1.7/textureSetDefinitionFormat.cmn.md
      if (supportedCompressedFormats.has('etc2')) {
        formats.push('ktx-etc2');
      }
      if (supportedCompressedFormats.has('dxt')) {
        formats.push('dds');
      }

      // I3S 1.8 selection
      // ktx2 wraps basis texture which at the edge case can be decoded as uncompressed image
      formats.push('ktx2');
    }

    formats.push('jpg');
    formats.push('png');
    return formats;
  }
}

async function loadNodePage(url: string, fetchFunction: FetchLike): Promise<NodePage> {
  const response = await fetchFunction(url);
  if (!response.ok) {
    throw new Error(`Failed to load I3S node page: ${response.status} ${response.statusText}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return await I3SNodePageLoaderWithParser.parse(arrayBuffer);
}

/** Returns the I3S texture format names whose WebGL compressed texture extension the browser exposes. */
function getSupportedGPUTextureFormats(): Set<string> {
  if (supportedGPUTextureFormats) {
    return supportedGPUTextureFormats;
  }
  const formats = new Set<string>();
  const gl = getWebGLContext();

  for (const prefix of BROWSER_PREFIXES) {
    for (const extension in WEBGL_EXTENSIONS) {
      if (gl && gl.getExtension(`${prefix}${extension}`)) {
        formats.add(WEBGL_EXTENSIONS[extension]);
      }
    }
  }
  if (gl) {
    // Release the probe context instead of waiting for garbage collection
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    // Cache only a real probe, so a failed one (no context available yet) is retried next time
    supportedGPUTextureFormats = formats;
  }
  return formats;
}

function getWebGLContext() {
  try {
    const canvas = document.createElement('canvas');
    return canvas.getContext('webgl');
  } catch {
    return null;
  }
}

/**
 * Return the renderer metadata for a Point scene layer without evaluating renderer expressions.
 * @param tileset - I3S scene-layer document
 * @returns typed Point renderer metadata when present
 */
function getPointRenderer(tileset: SceneLayer3D): I3SPointRenderer | undefined {
  if (tileset.layerType !== 'Point') {
    return undefined;
  }
  const renderer = tileset.drawingInfo?.renderer;
  return renderer && typeof renderer.type === 'string' ? (renderer as I3SPointRenderer) : undefined;
}

/**
 * Select a PointSymbol3D definition from Point renderer metadata.
 * @param renderer - Point renderer metadata
 * @returns point symbol when the renderer declares one
 */
function getPointSymbol(renderer?: I3SPointRenderer): I3SPointSymbol | undefined {
  const symbol = renderer?.symbol;
  return symbol && typeof symbol.type === 'string' ? symbol : undefined;
}
