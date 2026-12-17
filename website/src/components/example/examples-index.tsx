import React, {type ReactNode, useState} from 'react';
// Note: this is internal API and may change in a future release
// https://github.com/facebook/docusaurus/discussions/7457
import useBaseUrl from '@docusaurus/useBaseUrl';
import {useDocsSidebar} from '@docusaurus/plugin-content-docs/client';
import {
  MainExamples,
  ExamplesGroup,
  ExampleCard,
  ExampleHeader,
  ExampleLogo,
  ExampleThumbnail,
  ExampleTitle
} from './styled';
import {CURATED_EXAMPLES} from '../../../../examples/website/shared/example-catalog';

/** Static image used when a gallery thumbnail cannot be loaded. */
const DEFAULT_EXAMPLE_THUMBNAIL = '/images/maps.jpg';

/** Shows a stable thumbnail and handles image failures that predate React hydration. */
function ExampleImage({source, fallback}: {source: string; fallback: string}): ReactNode {
  const [failedSource, setFailedSource] = useState<string>();
  const displayedSource = failedSource === source ? fallback : source;

  /** Handles each primary request once, even if the fallback itself fails. */
  function showFallbackImage(): void {
    if (displayedSource !== fallback) {
      setFailedSource(source);
    }
  }

  return (
    <ExampleThumbnail>
      <img
        key={displayedSource}
        src={displayedSource}
        alt=""
        ref={image => {
          if (image?.complete && image.naturalWidth === 0) {
            showFallbackImage();
          }
        }}
        onError={showFallbackImage}
      />
    </ExampleThumbnail>
  );
}

function renderItem(item, getThumbnail, getLogo, defaultThumbnail) {
  const imageUrl = useBaseUrl(getThumbnail(item));
  const logoPath = getLogo?.(item);
  const logoUrl = useBaseUrl(logoPath || '');
  const fallbackImageUrl = useBaseUrl(defaultThumbnail);
  const {label, href} = item;

  return (
    <ExampleCard key={label} href={href}>
      {logoPath ? (
        <ExampleLogo>
          <img src={logoUrl} alt="" />
        </ExampleLogo>
      ) : (
        <ExampleImage source={imageUrl} fallback={fallbackImageUrl} />
      )}
      <ExampleTitle>
        <span>{label}</span>
      </ExampleTitle>
    </ExampleCard>
  );
}

function renderCategory({label, items}, getThumbnail, getLogo, defaultThumbnail) {
  return [
    <ExampleHeader key={`${label}-header`}>{label}</ExampleHeader>,
    <ExamplesGroup key={label}>
      {items.map(item => renderItem(item, getThumbnail, getLogo, defaultThumbnail))}
    </ExamplesGroup>
  ];
}

export default function ExamplesIndex({
  getThumbnail,
  getLogo,
  defaultThumbnail = DEFAULT_EXAMPLE_THUMBNAIL
}) {
  const mainSidebar = useDocsSidebar();
  const sidebarItems = mainSidebar?.items?.[0]?.items || mainSidebar?.items || [];
  const featuredImageRoot = useBaseUrl('/');
  const fallbackImageUrl = useBaseUrl(defaultThumbnail);

  return (
    <MainExamples>
      <ExampleHeader>Featured datasets</ExampleHeader>
      <ExamplesGroup>
        {CURATED_EXAMPLES.map(example => (
          <ExampleCard key={example.id} href={getExampleHref(example.surface, example.format)}>
            <ExampleImage
              source={`${featuredImageRoot}${example.thumbnail}`}
              fallback={fallbackImageUrl}
            />
            <ExampleTitle>
              <span>{example.label}</span>
              <small>{example.description}</small>
            </ExampleTitle>
          </ExampleCard>
        ))}
      </ExamplesGroup>
      {sidebarItems.map(item => {
        if (item.type === 'category' && item.items && item.label) {
          return renderCategory(item, getThumbnail, getLogo, defaultThumbnail);
        }
        return null;
      })}
    </MainExamples>
  );
}

function getExampleHref(surface: string, format: string): string {
  if (surface === 'tiles') {
    return format.toLowerCase() === 'pmtiles' ? '/examples/tiles/pmtiles' : '/examples/tiles/mvt';
  }
  if (surface === 'pointcloud') {
    return `/examples/pointclouds/${format.toLowerCase()}`;
  }
  return `/examples/geospatial/${format.toLowerCase()}`;
}
