import { mount } from '@vue/test-utils'
import { beforeEach, expect, it, vi } from 'vitest'
import FishPond from './FishPond.vue'
import { createPond } from './pond'

// How the page and the pond are connected. The pond itself needs a real browser: e2e/first-visit.spec.ts.

vi.mock('./pond', () => ({ createPond: vi.fn() }))
const pond = { resize: vi.fn(), feed: vi.fn(), setSeen: vi.fn(), setCalm: vi.fn(), stop: vi.fn() }

function mountPond() {
  const wrapper = mount(FishPond, { props: { picture: '/pond.webp' }, global: { stubs: { UIcon: true } } })
  return { wrapper, canvas: wrapper.get('canvas') }
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(createPond).mockReturnValue(pond)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as CanvasRenderingContext2D & ImageBitmapRenderingContext)
})

it.each(['Enter', ' '])('VISIT:BR4: a key that is held down feeds once, in the middle ("%s")', async (key) => {
  const { canvas } = mountPond()
  await canvas.trigger('keydown', { key })
  await canvas.trigger('keydown', { key, repeat: true })
  await canvas.trigger('keydown', { key, repeat: true })
  expect(pond.feed.mock.calls).toEqual([[]])
})

it('VISIT:BR4: a click without a place, as from a screen reader, feeds in the middle', async () => {
  const { canvas } = mountPond()
  canvas.element.click()
  expect(pond.feed.mock.calls).toEqual([[]])
  await canvas.trigger('click', { detail: 1 })
  expect(pond.feed.mock.calls[1]).toHaveLength(2)
})

it('stops the pond when somebody leaves the page', () => {
  const { wrapper } = mountPond()
  expect(pond.stop).not.toHaveBeenCalled()
  wrapper.unmount()
  expect(pond.stop).toHaveBeenCalledOnce()
})
