'use client';

import { useEffect } from 'react';
import { trackPurchaseOnce } from '@/lib/metaPixel';

export default function PurchasePixel({ orderRef, value }: { orderRef: string; value: number }) {
  useEffect(() => {
    trackPurchaseOnce(orderRef, value, { payment_method: 'transferencia' });
  }, [orderRef, value]);

  return null;
}
