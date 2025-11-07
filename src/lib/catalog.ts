import Papa from "papaparse";

export type RawCatalogRow = Record<string, string>;

export type Marketplace = "Amazon" | "Flipkart" | "Meesho" | "Myntra";

export interface UploadResult {
  originalHeaders: string[];
  rows: RawCatalogRow[];
}

export interface ListingRow {
  [key: string]: string | number;
}

export interface ListingBundle {
  headers: string[];
  rows: ListingRow[];
}

export function parseCsv(file: File): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors.length) {
          reject(results.errors[0].message);
          return;
        }
        const rows = results.data.filter((row) =>
          Object.values(row).some((value) => value && value.trim().length > 0),
        );
        resolve({
          originalHeaders: results.meta.fields ?? [],
          rows,
        });
      },
      error: (error) => reject(error.message),
    });
  });
}

function sanitize(value: string | undefined, fallback = ""): string {
  return value ? value.trim() : fallback;
}

function generateSearchKeywords(row: RawCatalogRow): string {
  const base = [
    row.title,
    row.brand,
    row.category,
    row.subcategory,
    row.material,
    row.color,
    row.keywords,
    row.tags,
  ]
    .filter(Boolean)
    .join(", ");

  return base
    .split(/[,\s]+/)
    .filter((word, index, list) => word.length > 2 && list.indexOf(word) === index)
    .slice(0, 25)
    .join(", ");
}

function bulletPoints(row: RawCatalogRow): string[] {
  const bullets: string[] = [];

  if (row.feature1) bullets.push(row.feature1);
  if (row.feature2) bullets.push(row.feature2);
  if (row.feature3) bullets.push(row.feature3);
  if (row.feature4) bullets.push(row.feature4);
  if (row.feature5) bullets.push(row.feature5);

  if (!bullets.length) {
    const defaults = [
      `${sanitize(row.brand)} ${sanitize(row.title)} designed for ${sanitize(row.category, "everyday use")}`,
      `Premium ${sanitize(row.material, "materials")} with ${sanitize(row.color, "rich")} finish`,
      `Assured quality control and quick dispatch`,
    ].filter(Boolean);
    return defaults;
  }

  return bullets;
}

function priceSeries(row: RawCatalogRow) {
  const mrp = Number.parseFloat(row.mrp ?? row.price ?? "0");
  const selling = Number.parseFloat(row.price ?? "0") || mrp * 0.85;
  const discount = Number.isFinite(mrp) && mrp > 0 ? Math.max(mrp - selling, 0) : 0;

  return {
    mrp: Number.isFinite(mrp) && mrp > 0 ? mrp.toFixed(2) : "",
    selling: Number.isFinite(selling) && selling > 0 ? selling.toFixed(2) : "",
    discountPercent:
      mrp > 0 ? Math.round(((mrp - selling) / mrp) * 100).toString() : "0",
    discount,
  };
}

const safeRandomId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID().slice(0, 8);
  }
  return Math.random().toString(36).slice(2, 10);
};

function amazonTemplate(row: RawCatalogRow): ListingRow {
  const bullet = bulletPoints(row);
  const price = priceSeries(row);

  return {
    "sku": sanitize(row.sku, `SKU-${safeRandomId()}`),
    "product-name": sanitize(row.title),
    "brand-name": sanitize(row.brand, "Private Label"),
    "product-description": sanitize(row.description, sanitize(row.long_description)),
    "item-type": sanitize(row.subcategory, "general"),
    "recommended-browse-nodes": sanitize(row.browse_node, "123456"),
    "external-product-id": sanitize(row.barcode),
    "external-product-id-type": row.barcode ? "EAN" : "",
    "manufacturer": sanitize(row.manufacturer, sanitize(row.brand, "Seller")),
    "part-number": sanitize(row.part_number),
    "update-delete": "Update",
    "standard-price": price.selling,
    "list-price": price.mrp,
    "quantity": sanitize(row.stock, "10"),
    "main-image-url": sanitize(row.main_image),
    "other-image-url1": sanitize(row.image_1),
    "other-image-url2": sanitize(row.image_2),
    "search-terms": generateSearchKeywords(row),
    "bullet-point1": bullet[0] ?? "",
    "bullet-point2": bullet[1] ?? "",
    "bullet-point3": bullet[2] ?? "",
    "bullet-point4": bullet[3] ?? "",
    "bullet-point5": bullet[4] ?? "",
    "generic-keywords": sanitize(row.tags),
    "material-type": sanitize(row.material),
    "item-dimension-unit-of-measure": "centimeters",
    "item-length": sanitize(row.length_cm),
    "item-width": sanitize(row.width_cm),
    "item-height": sanitize(row.height_cm),
    "item-weight": sanitize(row.weight_grams),
    "item-weight-unit-of-measure": "grams",
    "fulfillment-center-id": sanitize(row.fulfillment_channel, "DEFAULT"),
  };
}

function flipkartTemplate(row: RawCatalogRow): ListingRow {
  const bullets = bulletPoints(row);
  const price = priceSeries(row);
  return {
    "Seller SKU": sanitize(row.sku),
    "Listing Status": "ACTIVE",
    "Procurement SLA": "2",
    "HSN": sanitize(row.hsn_code, "000000"),
    "Title": sanitize(row.title),
    "Brand": sanitize(row.brand, "Private Label"),
    "Highlights": bullets.join(" | "),
    "Description": sanitize(row.description, sanitize(row.long_description)),
    "MRP": price.mrp,
    "Selling Price": price.selling,
    "Stock": sanitize(row.stock, "10"),
    "Weight (gms)": sanitize(row.weight_grams, "250"),
    "Length (cm)": sanitize(row.length_cm, "10"),
    "Width (cm)": sanitize(row.width_cm, "10"),
    "Height (cm)": sanitize(row.height_cm, "10"),
    "Main Image": sanitize(row.main_image),
    "Additional Images": [
      row.image_1,
      row.image_2,
      row.image_3,
      row.image_4,
    ]
      .filter(Boolean)
      .join(", "),
    "Category": sanitize(row.category),
    "Subcategory": sanitize(row.subcategory),
    "Color": sanitize(row.color),
    "Size": sanitize(row.size),
    "Country of Origin": sanitize(row.country_of_origin, "India"),
  };
}

function meeshoTemplate(row: RawCatalogRow): ListingRow {
  const price = priceSeries(row);
  return {
    "Catalogue Name": sanitize(row.title),
    "Design No": sanitize(row.sku),
    "Fabric": sanitize(row.material),
    "Colour": sanitize(row.color),
    "Occasion": sanitize(row.occasion, "Casual"),
    "MRP": price.mrp,
    "Selling": price.selling,
    "Margin": price.discount.toFixed(2),
    "Category": sanitize(row.category, "Lifestyle"),
    "Sub Category": sanitize(row.subcategory),
    "Description": sanitize(row.description),
    "Image 1": sanitize(row.main_image),
    "Image 2": sanitize(row.image_1),
    "Image 3": sanitize(row.image_2),
    "Care Instructions": sanitize(row.care, "Machine wash with like colours"),
    "Dispatch Time": sanitize(row.dispatch_sla, "2"),
  };
}

function myntraTemplate(row: RawCatalogRow): ListingRow {
  const price = priceSeries(row);
  return {
    "Style Code": sanitize(row.sku),
    "Product Title": sanitize(row.title),
    "USP": sanitize(row.feature1, "Premium quality with comfortable fit"),
    "Description": sanitize(row.description),
    "Brand": sanitize(row.brand),
    "Country of Origin": sanitize(row.country_of_origin, "India"),
    "MRP": price.mrp,
    "Discounted Price": price.selling,
    "Material": sanitize(row.material),
    "Pattern": sanitize(row.pattern),
    "Fit": sanitize(row.fit, "Regular Fit"),
    "Ideal For": sanitize(row.target_audience, "Men"),
    "Length": sanitize(row.length_cm),
    "Occasion": sanitize(row.occasion, "Casual"),
    "Primary Color": sanitize(row.color),
    "Size": sanitize(row.size),
    "Primary Image": sanitize(row.main_image),
    "Secondary Image": sanitize(row.image_1),
    "Season": sanitize(row.season, "All Season"),
  };
}

export function generateListing(
  rows: RawCatalogRow[],
  marketplace: Marketplace,
): ListingBundle {
  const builders: Record<Marketplace, () => { headers: string[]; rows: ListingRow[] }> =
    {
      Amazon: () => {
        const templateRows = rows.map((row) => amazonTemplate(row));
        const headers = Object.keys(templateRows[0] ?? {});
        return { headers, rows: templateRows };
      },
      Flipkart: () => {
        const templateRows = rows.map((row) => flipkartTemplate(row));
        const headers = Object.keys(templateRows[0] ?? {});
        return { headers, rows: templateRows };
      },
      Meesho: () => {
        const templateRows = rows.map((row) => meeshoTemplate(row));
        const headers = Object.keys(templateRows[0] ?? {});
        return { headers, rows: templateRows };
      },
      Myntra: () => {
        const templateRows = rows.map((row) => myntraTemplate(row));
        const headers = Object.keys(templateRows[0] ?? {});
        return { headers, rows: templateRows };
      },
    };

  return builders[marketplace]();
}

export function toCsv(bundle: ListingBundle): string {
  return Papa.unparse(bundle.rows, { columns: bundle.headers });
}
