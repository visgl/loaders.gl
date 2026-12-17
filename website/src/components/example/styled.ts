import styled from 'styled-components';
import {isMobile} from '../common';

/** Themed heading for a category in the example gallery. */
export const ExampleHeader = styled.div`
  font: bold 20px/28px var(--ifm-font-family-base);
  color: var(--ifm-heading-color);
  margin: 0 20px;
  display: inline-block;
  padding: 20px 20px 4px 0;
`;

export const MainExamples = styled.main`
  padding: 16px 0;
`;

export const ExamplesGroup = styled.main`
  display: flex;
  flex-wrap: wrap;
  padding: 16px;
`;

/** Link containing the example thumbnail or logo and its title. */
export const ExampleCard = styled.a`
  cursor: pointer;
  text-decoration: none;
  width: 50%;
  max-width: 240px;
  line-height: 0;
  padding: 4px;
  position: relative;

  &:hover {
    box-shadow: var(--ifm-global-shadow-md);
    text-decoration: none;
  }

  &:focus-visible {
    outline: 2px solid var(--ifm-link-color);
    outline-offset: -2px;
  }
  ${isMobile} {
    width: 33%;
    min-width: 200px;
  }
  @media screen and (max-width: 632px) {
    width: 50%;
  }
`;

/** Reserves thumbnail space independently of the image's loading state. */
export const ExampleThumbnail = styled.div`
  aspect-ratio: 16 / 9;
  background: var(--ifm-background-surface-color);
  overflow: hidden;

  > img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

/** Reserves the same thumbnail space for example logos. */
export const ExampleLogo = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  aspect-ratio: 16 / 9;
  padding: 24px;
  background: var(--ifm-color-white);
  img {
    width: 72%;
    height: 64%;
    object-fit: contain;
  }
`;

/** Shows the title as a caption on touch and as an overlay on mouse or keyboard focus. */
export const ExampleTitle = styled.div`
  position: absolute;
  display: flex;
  justify-content: center;
  flex-direction: column;
  color: var(--ifm-color-white);
  font-size: 1.5em;
  text-align: center;
  line-height: initial;
  width: 90%;
  height: 90%;
  top: 5%;
  left: 5%;
  border: solid 1px var(--ifm-color-white);
  opacity: 0;
  transition-property: opacity;
  transition-duration: var(--ifm-transition-slow);
  transition-timing-function: var(--ifm-transition-timing-default);
  ${ExampleCard}:focus-visible & {
    opacity: 1;
    background: rgba(8, 17, 31, 0.86);
  }

  @media (hover: hover) {
    ${ExampleCard}:hover & {
      opacity: 1;
      background: rgba(8, 17, 31, 0.86);
    }
  }

  @media (hover: none) {
    position: static;
    opacity: 1;
    width: auto;
    height: auto;
    border: 0;
    color: var(--ifm-font-color-base);
    font-size: 0.875rem;
    line-height: 1.3;
    padding: 6px 2px 10px;
    transition: none;

    ${ExampleCard}:focus-visible & {
      background: transparent;
    }

    small {
      color: var(--ifm-font-color-secondary);
      font-size: 0.75rem;
    }
  }
`;
