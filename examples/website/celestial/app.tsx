// SPDX-License-Identifier: MIT
import React, {useEffect, useRef, useState} from 'react';
import {
  applyPanelTheme,
  PANEL_THEME_DARK,
  BoxPanelContainer,
  CustomPanel,
  PanelManager,
  TabbedPanel
} from '@deck.gl-community/panels';
import {createPortal} from 'react-dom';
import {GaiaSky} from './gaia-sky';
import {About} from './about';
import {Atlas} from './atlas';
import './styles.css';
const OPEN_LMC =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('target') === 'lmc';
/** Keep a single dockable panel mounted while the active tab switches the view. */
export default function CelestialExample({
  assetPath = './example-assets/celestial/'
}: {
  /** Public directory containing the destination thumbnails, including the trailing slash. */
  assetPath?: string;
} = {}) {
  const explorerRef = useRef<HTMLElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [dockWidth, setDockWidth] = useState(286);
  const [dockLimit, setDockLimit] = useState(286);
  const dragOffset = useRef(0);
  const [sky, setSky] = useState(OPEN_LMC);
  const [atlasControls, setAtlasControls] = useState<HTMLElement>();
  const [aboutControls, setAboutControls] = useState<HTMLElement>();
  const [skyControls, setSkyControls] = useState<HTMLElement>();
  useEffect(() => {
    const parentElement = explorerRef.current;
    const contentElement = workspaceRef.current;
    if (!parentElement || !contentElement) return;
    applyPanelTheme(parentElement, {
      ...PANEL_THEME_DARK,
      '--menu-background': '#101925',
      '--menu-weak-background': '#101925',
      '--panel-content-background': 'transparent',
      '--menu-shadow': 'none',
      '--menu-border': 'none',
      '--panel-accent-color': '#80c9ff'
    });
    // The native divider caps panel width at 45%, even on narrow screens.
    const observer = new ResizeObserver(() => {
      setDockLimit(Math.max(200, parentElement.clientWidth - 180));
    });
    observer.observe(parentElement);
    const manager = new PanelManager({parentElement, contentElement});
    const atlas = new CustomPanel({
      id: 'celestial-atlas',
      title: '3D Atlas',
      onRenderHTML: (element) => {
        setAtlasControls(element);
        return () => setAtlasControls(undefined);
      }
    });
    const sky = new CustomPanel({
      id: 'celestial-sky',
      title: 'Gaia Sky',
      onRenderHTML: (element) => {
        setSkyControls(element);
        return () => setSkyControls(undefined);
      }
    });
    const about = new CustomPanel({
      id: 'about',
      title: 'About',
      onRenderHTML: (element) => {
        setAboutControls(element);
        return () => setAboutControls(undefined);
      }
    });
    const tabs = new TabbedPanel({
      id: 'celestial-view',
      title: '',
      panels: [atlas, sky, about],
      defaultActivePanelId: OPEN_LMC ? sky.id : atlas.id,
      onActivePanelIdChange: (id) => {
        if (id !== about.id) setSky(id === sky.id);
      }
    });
    manager.setProps({
      components: [
        new BoxPanelContainer({
          id: 'celestial-info',
          title: 'Gaia',
          panel: tabs,
          placement: 'top-left',
          pinnable: true,
          side: 'left',
          widthPx: 286,
          resizable: false,
          defaultPinned: parentElement.clientWidth > 640,
          collapsible: true,
          defaultOpen: true
        })
      ]
    });
    return () => {
      observer.disconnect();
      manager.finalize();
    };
  }, []);
  return (
    <main
      className="celestial-explorer"
      ref={explorerRef}
      style={{'--gaia-dock-width': Math.min(dockWidth, dockLimit) + 'px'} as React.CSSProperties}
    >
      {aboutControls && createPortal(<About />, aboutControls)}
      <div className="celestial-workspace" ref={workspaceRef}>
        <div
          role="separator"
          className="gaia-resize"
          aria-label="Resize Gaia"
          aria-orientation="vertical"
          aria-valuenow={Math.min(dockWidth, dockLimit)}
          aria-valuemin={200}
          aria-valuemax={dockLimit}
          tabIndex={0}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            dragOffset.current = event.clientX - Math.min(dockWidth, dockLimit);
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              setDockWidth(
                Math.min(dockLimit, Math.max(200, Math.round(event.clientX - dragOffset.current)))
              );
            }
          }}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            setDockWidth(
              Math.min(
                dockLimit,
                Math.max(
                  200,
                  Math.min(dockWidth, dockLimit) + (event.key === 'ArrowLeft' ? -10 : 10)
                )
              )
            );
          }}
        />
        {sky ? (
          <GaiaSky initialCloud={OPEN_LMC} controls={skyControls} />
        ) : (
          <Atlas assetPath={assetPath} controls={atlasControls} />
        )}
      </div>
    </main>
  );
}
