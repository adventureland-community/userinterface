export const PORTRAIT_STYLES = `
.cow-portrait {
  flex: none;
  overflow: hidden;
  line-height: 0;
  image-rendering: pixelated;
}
.cow-face {
  display: inline-block;
  flex: none;
  overflow: hidden;
  vertical-align: middle;
  background: linear-gradient(160deg, var(--class-color), #23262c 75%);
  border-radius: 50%;
}
.cow-face .cow-portrait { display: block; }
.cow-portrait.is-monster {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  overflow: visible;
}
`;
