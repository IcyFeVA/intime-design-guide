/** Event that turns X-ray mode on, so a page can offer a "Turn on X-ray" button. */
export const XRAY_OPEN_EVENT = 'intime:xray-open'

export const openXRay = () => window.dispatchEvent(new Event(XRAY_OPEN_EVENT))
