import React, {type ReactNode, useSyncExternalStore} from 'react';
import {useLocation} from '@docusaurus/router';
import OriginalSidebar from '@theme-original/DocRoot/Layout/Sidebar';
import DesktopSidebarContent from '@theme/DocSidebar/Desktop/Content';
import type {Props} from '@theme/DocRoot/Layout/Sidebar';

import styles from './styles.module.css';

/** Compact widths that can show both the navigation tree and the document. */
const compactSidebarQuery =
  '(680px <= width < 997px) and (pointer: coarse) and (orientation: landscape), ' +
  '(680px <= width < 997px) and (horizontal-viewport-segments: 2)';

/** Reacts to viewport rotation, resizing, and changes in device posture. */
function subscribeToSidebarLayout(onChange: () => void): () => void {
  const media = window.matchMedia(compactSidebarQuery);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

/** Reads the current client layout. */
function getSidebarLayout(): boolean {
  return window.matchMedia(compactSidebarQuery).matches;
}

/** Matches Docusaurus's default sidebar markup during server rendering. */
function getServerSidebarLayout(): boolean {
  return false;
}

/** Keeps section navigation visible beside docs and examples on wider touch screens. */
export default function Sidebar(props: Props): ReactNode {
  const {pathname} = useLocation();
  const showCompactSidebar = useSyncExternalStore(
    subscribeToSidebarLayout,
    getSidebarLayout,
    getServerSidebarLayout
  );

  return (
    <>
      <OriginalSidebar {...props} />
      {showCompactSidebar && (
        <aside className={`theme-doc-sidebar-container ${styles.compactSidebar}`}>
          <DesktopSidebarContent sidebar={props.sidebar} path={pathname} />
        </aside>
      )}
    </>
  );
}
