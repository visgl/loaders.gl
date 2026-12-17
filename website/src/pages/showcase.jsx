import React from 'react';
import Layout from '@theme/Layout';
import styled from 'styled-components';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {joinPath} from '../utils/data-utils';

import items from '../../showcase.json';
/** Caps the showcase width while keeping viewport padding inside the column. */
const ShowcaseContainer = styled.div`
  box-sizing: border-box;
  padding: 60px 12px;
  width: 100%;
  max-width: 800px;
  margin: 0 auto;
  font-size: 14px;

  @media screen and (max-width: 600px) {
    padding: 12px;
  }
`;

/** Keeps each project in two columns until the thumbnail needs a full row. */
const ProjectCard = styled.article`
  display: grid;
  grid-template-columns: 32% minmax(0, 1fr);

  @media screen and (max-width: 720px) {
    grid-template-columns: 49% minmax(0, 1fr);
  }

  @media screen and (max-width: 480px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

/** Displays the project preview and its optional hover title. */
const Thumbnail = styled.a`
  align-self: start;
  position: relative;
  display: block;

  img {
    display: block;
    width: 100%;
  }

  @media (hover: hover) {
    &::after {
      content: attr(data-title);
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      padding: 12%;
      text-align: center;
      font-size: 1.4em;
      background: var(--ifm-background-surface-color);
      color: var(--ifm-heading-color);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.4s;
    }

    &:hover::after {
      opacity: 0.9;
    }
  }
`;

/** Keeps project details readable in either theme and at any card height. */
const ProjectInfo = styled.div`
  background: var(--ifm-background-surface-color);
  padding: 12px 20px;
  overflow-wrap: anywhere;

  h2 {
    color: var(--ifm-font-color-base);
  }

  p:last-child {
    margin-bottom: 0;
  }

  @media screen and (max-width: 480px) {
    padding: 12px;
  }
`;

/** Renders the labeled external links for a project. */
function renderLink(label, url, index) {
  const separator = index > 0 ? ' | ' : '';
  const prefix = label.search(/[A-Z0-9]\w+/);

  return (
    <span key={index}>
      {separator}
      {label.slice(0, prefix)}
      <a href={url} target="_blank" rel="noopener noreferrer">
        {label.slice(prefix)}
      </a>
    </span>
  );
}

/** Displays projects built with loaders.gl. */
export default function Showcase() {
  const baseUrl = useBaseUrl('/');

  return (
    <Layout title="Showcase" description="Projects built with loaders.gl">
      <ShowcaseContainer>
        <p>
          <i>
            Would you like us to feature your project?
            <a href="https://github.com/visgl/loaders.gl/issues"> Let us know!</a>
          </i>
        </p>

        {items.map(({name, url, image, links, description}) => (
          <ProjectCard key={name}>
            <Thumbnail href={url} data-title={name} aria-label={name}>
              <img src={joinPath(baseUrl, image)} alt="" />
            </Thumbnail>
            <ProjectInfo>
              <a href={url} target="_blank" rel="noopener noreferrer">
                <h2>{name}</h2>
              </a>
              {Object.keys(links).length > 0 && (
                <p>{Object.entries(links).map(([label, link], index) => renderLink(label, link, index))}</p>
              )}
              <p>{description}</p>
            </ProjectInfo>
          </ProjectCard>
        ))}
      </ShowcaseContainer>
    </Layout>
  );
}
