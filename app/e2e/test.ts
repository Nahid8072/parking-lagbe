// A stand-in for Google Maps. The tests need no key, cost nothing and never reach Google. It keeps
// the parts of its interface that the website uses, and draws the markers at their real places. It
// does not show that a key, the map ID, the quota or the gestures of the real map work.
import { test as base, type Page } from '@playwright/test';

/** Runs in the page in place of Google's script. */
function fakeGoogle() {
  type Point = { lat: number; lng: number };
  type Listener = (e?: unknown) => void;
  const w = window as unknown as { google: { maps: Record<string, unknown> }; __maps: FakeMap[] };
  w.__maps = [];
  const plain = (p: Point | { toJSON(): Point }) => ('toJSON' in p ? p.toJSON() : p);
  const latLng = (p: Point) => ({ lat: () => p.lat, lng: () => p.lng, toJSON: () => p });
  const listen = (target: { listeners: Record<string, Set<Listener>> }, name: string, f: Listener) => {
    (target.listeners[name] ??= new Set()).add(f);
    return { remove: () => target.listeners[name].delete(f) };
  };
  const x = (lng: number, z: number) => ((lng + 180) / 360) * 256 * 2 ** z;
  const y = (lat: number, z: number) => (0.5 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / (2 * Math.PI)) * 256 * 2 ** z;
  const toPoint = (px: number, py: number, z: number): Point => ({
    lng: (px / (256 * 2 ** z)) * 360 - 180,
    lat: (Math.atan(Math.sinh((0.5 - py / (256 * 2 ** z)) * 2 * Math.PI)) * 180) / Math.PI,
  });

  class FakeMap {
    listeners: Record<string, Set<Listener>> = {};
    markers = new Set<FakeMarker>();
    center: Point;
    zoom: number;
    timer = 0;
    constructor(
      public div: HTMLElement,
      options: { center: Point; zoom: number },
    ) {
      this.center = plain(options.center);
      this.zoom = options.zoom;
      div.classList.add('gm-style');
      Object.assign(div.style, { position: 'relative', overflow: 'hidden', touchAction: 'none', background: '#e5e3df' });
      w.__maps.push(this);
      new ResizeObserver(() => this.changed()).observe(div);
      let from: { x: number; y: number; moved: boolean } | null = null;
      div.addEventListener('pointerdown', (e) => (from = { x: e.clientX, y: e.clientY, moved: false }));
      div.addEventListener('pointermove', (e) => {
        if (!from || Math.hypot(e.clientX - from.x, e.clientY - from.y) < 4) return;
        if (!from.moved) this.fire('dragstart');
        this.pan(from.x - e.clientX, from.y - e.clientY);
        from = { x: e.clientX, y: e.clientY, moved: true };
      });
      div.addEventListener('pointerup', (e) => {
        const tap = from && !from.moved;
        from = null;
        if (!tap || (e.target as Element).closest('gmp-advanced-marker')) return;
        this.fire('click', { latLng: latLng(this.at(e.clientX, e.clientY)), domEvent: e, stop: () => {} });
      });
    }
    at(clientX: number, clientY: number) {
      const r = this.div.getBoundingClientRect();
      return toPoint(x(this.center.lng, this.zoom) + clientX - r.left - r.width / 2, y(this.center.lat, this.zoom) + clientY - r.top - r.height / 2, this.zoom);
    }
    pan(dx: number, dy: number) {
      this.center = toPoint(x(this.center.lng, this.zoom) + dx, y(this.center.lat, this.zoom) + dy, this.zoom);
      this.changed();
    }
    fire(name: string, e?: unknown) {
      this.listeners[name]?.forEach((f) => f(e));
    }
    changed() {
      this.markers.forEach((m) => m.place());
      this.fire('bounds_changed');
      clearTimeout(this.timer);
      this.timer = window.setTimeout(() => {
        this.fire('tilesloaded');
        this.fire('idle');
      }, 50);
    }
    addListener(name: string, f: Listener) {
      return listen(this, name, f);
    }
    getDiv() {
      return this.div;
    }
    getCenter() {
      return latLng(this.center);
    }
    getZoom() {
      return this.zoom;
    }
    getHeading() {
      return 0;
    }
    getTilt() {
      return 0;
    }
    getBounds() {
      const r = this.div.getBoundingClientRect();
      const ne = this.at(r.right, r.top);
      const sw = this.at(r.left, r.bottom);
      return {
        getNorthEast: () => latLng(ne),
        getSouthWest: () => latLng(sw),
        toJSON: () => ({ north: ne.lat, east: ne.lng, south: sw.lat, west: sw.lng }),
        contains: (p: Point) => p.lat <= ne.lat && p.lat >= sw.lat && p.lng <= ne.lng && p.lng >= sw.lng,
      };
    }
    setOptions(o: { center?: Point; zoom?: number }) {
      this.moveCamera(o);
    }
    moveCamera({ center, zoom }: { center?: Point; zoom?: number }) {
      const same = (!center || (plain(center).lat === this.center.lat && plain(center).lng === this.center.lng)) && (zoom ?? this.zoom) === this.zoom;
      if (center) this.center = plain(center);
      this.zoom = zoom ?? this.zoom;
      if (!same) this.changed();
    }
    panTo(center: Point) {
      this.moveCamera({ center });
    }
  }

  class FakeMarker extends HTMLElement {
    listeners: Record<string, Set<Listener>> = {};
    #map: FakeMap | null = null;
    #position: Point | null = null;
    #content: Element | null = null;
    gmpDraggable = false;
    anchorLeft = '-50%';
    anchorTop = '-100%';
    constructor() {
      super();
      this.addEventListener('click', () => this.#clickable && this.dispatchEvent(new Event('gmp-click')));
      this.addEventListener('pointerdown', (e) => {
        if (!this.gmpDraggable) return;
        e.stopPropagation();
        this.setPointerCapture(e.pointerId);
        const move = (m: PointerEvent) => {
          this.#position = this.#map!.at(m.clientX, m.clientY);
          this.place();
        };
        this.addEventListener('pointermove', move);
        this.addEventListener(
          'pointerup',
          (u) => {
            u.stopPropagation();
            this.removeEventListener('pointermove', move);
            this.listeners.dragend?.forEach((f) => f({ latLng: latLng(this.#position!) }));
          },
          { once: true },
        );
      });
    }
    #clickable = false;
    set gmpClickable(on: boolean) {
      this.#clickable = on;
      if (on) {
        this.setAttribute('role', 'button');
        this.tabIndex = 0;
      }
    }
    set content(e: Element) {
      this.#content = e;
      this.replaceChildren(e);
    }
    get content(): Element | null {
      return this.#content;
    }
    set position(p: Point) {
      this.#position = p;
      this.place();
    }
    set map(m: FakeMap | null) {
      this.#map?.markers.delete(this);
      this.#map = m;
      m?.markers.add(this);
      if (m) m.div.append(this);
      else this.remove();
      this.place();
    }
    place() {
      const map = this.#map;
      this.style.display = this.#position ? '' : 'none'; // it has no place on the map yet
      if (!map || !this.#position) return;
      const left = x(this.#position.lng, map.zoom) - x(map.center.lng, map.zoom) + map.div.offsetWidth / 2;
      const top = y(this.#position.lat, map.zoom) - y(map.center.lat, map.zoom) + map.div.offsetHeight / 2;
      Object.assign(this.style, { position: 'absolute', left: `${left}px`, top: `${top}px`, transform: `translate(${this.anchorLeft}, ${this.anchorTop})` });
    }
    set zIndex(n: number) {
      this.style.zIndex = String(n);
    }
  }
  customElements.define('gmp-advanced-marker', FakeMarker);

  const all = { Map: FakeMap, AdvancedMarkerElement: FakeMarker };
  Object.assign(w.google.maps, all, {
    version: '3.65.0',
    importLibrary: async () => all,
    Settings: { getInstance: () => ({}) },
    event: { addListener: listen, clearInstanceListeners: (t: FakeMap) => (t.listeners = {}) },
  });
  (w.google.maps.__ib__ as () => void)();
}

const google = /^https:\/\/[^/]*\.(googleapis|gstatic|google)\.com\//;

/** Every request that would have gone to Google, in order. */
export const googleRequests = new WeakMap<Page, string[]>();

export const test = base.extend({
  page: async ({ page }, go) => {
    const requests: string[] = [];
    googleRequests.set(page, requests);
    await page.route(google, (route) => {
      const url = route.request().url();
      requests.push(url);
      if (!url.startsWith('https://maps.googleapis.com/maps/api/js?')) return route.abort();
      return route.fulfill({ contentType: 'text/javascript', body: `(${fakeGoogle.toString()})()` });
    });
    await go(page);
  },
});
export { expect } from '@playwright/test';
