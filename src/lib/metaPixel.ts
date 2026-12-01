// Helpers para Meta (Facebook) Pixel.
// El ID se configura con la variable de entorno NEXT_PUBLIC_META_PIXEL_ID.
// Si no está definida, todas las funciones son no-op.

export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() || '';

type FbqParams = Record<string, unknown>;

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

// Si el script base todavía no se ejecutó, reintenta durante ~5s para no perder el evento.
function fbq(...args: unknown[]) {
  if (!META_PIXEL_ID || typeof window === 'undefined') return;
  let attempts = 0;
  const send = () => {
    if (typeof window.fbq === 'function') {
      window.fbq(...args);
    } else if (attempts++ < 25) {
      setTimeout(send, 200);
    }
  };
  send();
}

export function trackPageView() {
  fbq('track', 'PageView');
}

export function trackEvent(event: string, params?: FbqParams, eventId?: string) {
  if (eventId) {
    fbq('track', event, params ?? {}, { eventID: eventId });
  } else {
    fbq('track', event, params ?? {});
  }
}

export interface PixelItem {
  id: string;
  name?: string;
  price: number;
  quantity: number;
  category?: string;
}

export function trackViewContent(item: Omit<PixelItem, 'quantity'>) {
  trackEvent('ViewContent', {
    content_ids: [item.id],
    content_name: item.name,
    content_category: item.category || undefined,
    content_type: 'product',
    value: item.price,
    currency: 'ARS',
  });
}

export function trackAddToCart(item: PixelItem) {
  trackEvent('AddToCart', {
    content_ids: [item.id],
    content_name: item.name,
    content_type: 'product',
    contents: [{ id: item.id, quantity: item.quantity, item_price: item.price }],
    value: item.price * item.quantity,
    currency: 'ARS',
  });
}

export function trackInitiateCheckout(items: PixelItem[], paymentMethod?: string) {
  trackEvent('InitiateCheckout', {
    content_ids: items.map((i) => i.id),
    content_type: 'product',
    contents: items.map((i) => ({ id: i.id, quantity: i.quantity, item_price: i.price })),
    num_items: items.reduce((acc, i) => acc + i.quantity, 0),
    value: items.reduce((acc, i) => acc + i.price * i.quantity, 0),
    currency: 'ARS',
    payment_method: paymentMethod,
  });
}

/**
 * Dispara Purchase una sola vez por pedido (evita duplicados si el cliente
 * recarga la página de confirmación). Usa la referencia del pedido como eventID.
 */
export function trackPurchaseOnce(orderRef: string, value: number, params?: FbqParams) {
  if (!META_PIXEL_ID || typeof window === 'undefined') return;
  const key = `fbq_purchase_${orderRef}`;
  try {
    if (window.localStorage.getItem(key)) return;
    window.localStorage.setItem(key, '1');
  } catch {
    // localStorage no disponible: igual disparamos
  }
  trackEvent('Purchase', { value, currency: 'ARS', ...params }, `purchase_${orderRef}`);
}
