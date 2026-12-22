import { describe, expect, it } from 'vitest';
import { emailHref, phoneHref, websiteHref } from '../../src/lib/format/contact';

describe('contact hrefs', () => {
  it('accepts http(s) websites and adds https when the scheme is missing', () => {
    expect(websiteHref('https://example.test')).toBe('https://example.test/');
    expect(websiteHref('example.test/path')).toBe('https://example.test/path');
    expect(websiteHref('  http://example.test  ')).toBe('http://example.test/');
  });

  it('rejects non-http website schemes and empty values', () => {
    expect(websiteHref('javascript:alert(1)')).toBeNull();
    expect(websiteHref('data:text/html,hi')).toBeNull();
    expect(websiteHref('')).toBeNull();
  });

  it('builds tel links from digits and a leading plus only', () => {
    expect(phoneHref('07 878 1234')).toBe('tel:078781234');
    expect(phoneHref('+64 (0)7-878-1234')).toBe('tel:+64078781234');
    expect(phoneHref('call me')).toBeNull();
  });

  it('builds mailto links for plausible addresses', () => {
    expect(emailHref('hello@example.test')).toBe('mailto:hello@example.test');
    expect(emailHref('not-an-email')).toBeNull();
  });
});
