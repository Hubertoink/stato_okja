import { afterEach, describe, expect, it, vi } from 'vitest';
import { animateLogin, loginLayout } from './loginField';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('login background', () => {
  it.each([
    [390, 844],
    [1440, 900],
    [3840, 2160],
    [7680, 2160],
  ])('keeps the centered crop with bounded work at %i × %i', (width, height) => {
    const view = loginLayout(width, height);
    expect(view.left + width / 2 / view.scale).toBeCloseTo(0);
    expect(view.top + height / 2 / view.scale).toBeCloseTo(0);
    expect(Math.max((-2 * view.left) / 3556, (-2 * view.top) / 2000)).toBeCloseTo(1 / 2.6);
    expect(view.width).toBeLessThanOrEqual(1180);
    expect(view.height).toBeLessThanOrEqual(830);
    expect(view.nx * view.ny).toBeLessThan(3200);
  });

  it('limits updates, draws a still for reduced motion, and stops when hidden or removed', () => {
    const canvas = document.createElement('canvas');
    Object.defineProperties(canvas, { clientWidth: { value: 360 }, clientHeight: { value: 800 } });
    const ctx = {
      createImageData: (width: number, height: number) => ({
        width,
        height,
        data: new Uint8ClampedArray(width * height * 4),
      }),
      putImageData: vi.fn(),
      drawImage: vi.fn(),
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      ctx as unknown as CanvasRenderingContext2D,
    );
    const media = Object.assign(new EventTarget(), { matches: false });
    vi.stubGlobal('matchMedia', () => media);
    let show: (visible: boolean) => void = () => {};
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
          show = (visible) => cb([{ isIntersecting: visible }]);
        }
        observe() {}
        disconnect() {}
      },
    );
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
    let next: FrameRequestCallback | undefined;
    vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => {
      next = fn;
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', () => {
      next = undefined;
    });
    function tick(time: number) {
      const fn = next;
      next = undefined;
      fn?.(time);
    }
    const stop = animateLogin(canvas, 'grain.png');
    show(true);
    for (let i = 0; i < 120; i++) tick(1000 + (i * 1000) / 120);
    expect(ctx.drawImage).toHaveBeenCalledTimes(30);
    expect(ctx.putImageData.mock.calls[0][0].data.some((v: number) => v > 0)).toBe(true);
    show(false);
    expect(next).toBeUndefined();
    media.matches = true;
    show(true);
    tick(2500);
    expect(ctx.drawImage).toHaveBeenCalledTimes(31);
    expect(next).toBeUndefined();
    media.matches = false;
    media.dispatchEvent(new Event('change'));
    expect(next).toBeDefined();
    stop?.();
    media.dispatchEvent(new Event('change'));
    expect(next).toBeUndefined();
  });
});
