# Customer Measurement Information — Client Discussion

## Current Implementation (Phase 1)

Measurement information is stored as a **single free-text field** on the customer profile.

```
measurementInfo: "Height: 170cm, Weight: 65kg, Bust: 90cm, Waist: 70cm, Hips: 95cm"
```

**Pros:** Simple, flexible — staff can enter anything in any format.  
**Cons:** Cannot filter/sort by individual values; no validation on units or ranges.

---

## Option A — Keep Free Text (current)

No changes needed. Staff type measurements however they like.

**Best for:** Businesses that record non-standard measurements or don't need to search/filter by them.

---

## Option B — Structured Numeric Fields

Store each measurement as a separate number:

| Field  | Unit | Example |
| ------ | ---- | ------- |
| Height | cm   | 170.5   |
| Weight | kg   | 65.0    |
| Bust   | cm   | 90.0    |
| Waist  | cm   | 70.0    |
| Hips   | cm   | 95.0    |

**Pros:** Can filter (e.g. "customers with waist < 70cm"), validate ranges, display consistently.  
**Cons:** More rigid — cannot add custom measurements without a schema change.

**Migration effort:** Small — replace one text column with 5 decimal columns.

---

## Option C — Structured + Custom (Most Flexible)

Structured fields for common body measurements **plus** a free-text `measurementNote` for anything extra.

**Best for:** Tailoring or clothing POS where precise filtering is important.

---

## Questions for Client

1. **Do staff need to search or filter customers by measurement values?** (e.g. "find all customers with bust > 90cm")
2. **Are the measurements always body measurements** (height/weight/bust/waist/hips), or does the business record other types (shoe size, inseam, neck, etc.)?
3. **Will measurements be used to recommend products** or calculate anything automatically in the future?
4. **Who enters measurements?** (front desk staff vs. dedicated tailor/stylist)

---

## Recommendation

- If measurements are just **reference notes** for staff → stay with **Option A (free text)**.
- If measurements drive **product recommendations or filtering** → upgrade to **Option B or C**.

Option A can be migrated to B/C later with a data migration, so starting simple is low-risk.
