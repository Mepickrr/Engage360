// Mock Shopify accounts linked to the logged-in seller. Prototype only —
// in production this list comes from the seller's Fastrr/Shopify mapping.
export const LINKED_STORE_ACCOUNTS = [
  {
    id: "acc-mystore1",
    domain: "mystore1.myshopify.com",
    cid: "CID-104382",
    email: "hello@mystore.in",
    phone: "+91 98765 43210",
  },
  {
    id: "acc-mystore2",
    domain: "mystore2.myshopify.com",
    cid: "CID-104519",
    email: "hello@mystore.in",
    phone: "+91 98765 43210",
  },
  {
    id: "acc-homeloom",
    domain: "homeloom-outlet.myshopify.com",
    cid: "CID-108877",
    email: "ops@homeloom.in",
    phone: "+91 99001 22334",
  },
];

export function makeEngageAccountId(seed) {
  // Deterministic-looking id so the confirmation screen has something concrete.
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) % 900000;
  return `ENG-${100000 + h}`;
}
