import { describe, expect, it } from 'vitest';
import { pieces, safeHref, withoutOpenLink } from './links';

describe('safeHref', () => {
  it('allows site paths, John’s email and his own hosts', () => {
    expect(safeHref('/labs')).toBe('/labs');
    expect(safeHref('mailto:johnrubinodesign@gmail.com')).toBe('mailto:johnrubinodesign@gmail.com');
    expect(safeHref('https://johnrubino.substack.com/p/x')).toBe('https://johnrubino.substack.com/p/x');
  });

  it('refuses everything else', () => {
    for (const bad of ['//evil.com', 'https://evil.com', 'http://johnrubino.substack.com', 'javascript:alert(1)', 'mailto:someone@else.com', 'data:text/html,hi']) {
      expect(safeHref(bad)).toBeNull();
    }
  });
});

describe('pieces', () => {
  it('splits text and links, and keeps unsafe labels as text', () => {
    expect(pieces('See [Labs](/labs) or [this](https://evil.com).')).toEqual([
      { text: 'See ' },
      { text: 'Labs', href: '/labs' },
      { text: ' or ' },
      { text: 'this' },
      { text: '.' },
    ]);
  });
});

describe('email mentions', () => {
  it('links a bare email or mailto, and drops mailto from labels', () => {
    expect(pieces('Email him at mailto:johnrubinodesign@gmail.com.')).toEqual([
      { text: 'Email him at ' },
      { text: 'johnrubinodesign@gmail.com', href: 'mailto:johnrubinodesign@gmail.com' },
      { text: '.' },
    ]);
    expect(pieces('[mailto:johnrubinodesign@gmail.com](mailto:johnrubinodesign@gmail.com)')).toEqual([
      { text: 'johnrubinodesign@gmail.com', href: 'mailto:johnrubinodesign@gmail.com' },
    ]);
  });
});

describe('withoutOpenLink', () => {
  it('hides a half-written link and keeps finished ones', () => {
    expect(withoutOpenLink('Read it here: [The es')).toBe('Read it here:');
    expect(withoutOpenLink('Read [it](/writ')).toBe('Read');
    expect(withoutOpenLink('Read [it](/writing) now')).toBe('Read [it](/writing) now');
  });
});
