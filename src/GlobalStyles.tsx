/**
 * GlobalStyle
 *
 * Plain CSS reset and base styles, rendered once as a <style> element.
 */
import {tokenVariables} from './theme/cssVariables';
import {colors, fontFamily, lineHeight} from './theme/tokens';

const css = `
  :root {
    ${tokenVariables.join('\n    ')}
  }

  html, body, div, span, applet, object, iframe,
   h1, h2, h3, h4, h5, h6, p, blockquote, pre,
   a, abbr, acronym, address, big, cite, code,
   del, dfn, em, img, ins, kbd, q, s, samp,
   small, strike, strong, sub, sup, tt, var,
   b, u, i, center,
   dl, dt, dd, ol, ul, li,
   fieldset, form, label, legend,
   table, caption, tbody, tfoot, thead, tr, th, td,
   article, aside, canvas, details, embed,
   figure, figcaption, footer, header, hgroup,
   menu, nav, output, ruby, section, summary,
   time, mark, audio, video {
     margin: 0;
     padding: 0;
     border: 0;
     font-size: 100%;
     font: inherit;
     vertical-align: baseline;
   }
   html, body, #root{
    height: 100%;
  }

   a {
     text-decoration: none;
   }
   /* HTML5 display-role reset for older browsers */
   article, aside, details, figcaption, figure,
   footer, header, hgroup, menu, nav, section {
     display: block;
   }
   ol, ul {
     list-style: none;
   }
   blockquote, q {
     quotes: none;
   }
   blockquote:before, blockquote:after,
   q:before, q:after {
     content: '';
     content: none;
   }
   table {
     border-collapse: collapse;
     border-spacing: 0;
   }

   *, *::before, *::after {
     box-sizing: border-box;
   }

   button, input, textarea {
     font: inherit;
     color: inherit;
   }

   button {
     cursor: pointer;
   }

   body {
     background-color: ${colors.fill.gray};
     color: ${colors.text.primary};
     line-height: ${lineHeight};
     margin: 0;
     padding: 0;
     font-family: ${fontFamily};
     font-size: 16px;
     height: 100%;
   }

   @media (prefers-reduced-motion: reduce) {
     *, ::before, ::after {
       animation: none !important;
       transition: none !important;
     }
   }
 `;

export default function GlobalStyle() {
  return <style>{css}</style>;
}
