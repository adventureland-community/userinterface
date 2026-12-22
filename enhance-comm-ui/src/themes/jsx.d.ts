/** React comes from the page without types; this is what JSX itself needs */
declare namespace JSX {
  interface IntrinsicElements {
    [tag: string]: any;
  }
  interface IntrinsicAttributes {
    key?: string | number;
  }
  interface ElementChildrenAttribute {
    children: unknown;
  }
}
