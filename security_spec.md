# Security Specification & Hardening: Sthefy Joyas en Acero

## 1. Data Invariants
1. Products cannot have negative stock or negative selling prices.
2. Sales must have a valid ticket number, payment method, non-negative totals, and at least one item.
3. Return records must reference an existing product and have a positive return quantity.
4. Stock adjustments must record previous stock, new stock, and reason.
5. All IDs must adhere to standard alphanumeric characters, dashes, and underscores.

## 2. Dirty Dozen Malicious Payloads
1. **Invalid Product Price Negative**: `{ "sellingPrice": -50000, "name": "Anillo Malicioso" }` -> REJECT
2. **Product Huge String ID Injection**: ID > 128 chars -> REJECT
3. **Ghost Field Poisoning**: `{ "id": "p1", "name": "Aro", "isAdminOverride": true }` -> REJECT
4. **Sale with Negative Total**: `{ "id": "s1", "total": -10000 }` -> REJECT
5. **Sale Tampering with Completed Status**: Modifying already completed sale total -> REJECT
6. **Return with Zero or Negative Quantity**: `{ "quantity": -5 }` -> REJECT
7. **Adjustment with Missing Reason**: `{ "productId": "p1", "difference": 10 }` -> REJECT
8. **Unauthorized System Override**: Modifying server timestamps with forged future dates -> REJECT
9. **XSS Payload in Product Description**: `<script>alert(1)</script>` in unescaped buffer -> REJECT
10. **Empty SKU Creation**: `{ "name": "Collar", "sku": "" }` -> REJECT
11. **Negative Stock Insertion**: `{ "stock": -999 }` -> REJECT
12. **Malformed JSON Injection**: Non-object array injected into collection document -> REJECT
