import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";

const db = new DatabaseSync("./data/jeevan-enterprise.sqlite", { readOnly: true });
const cats = db
  .prepare("select id,en,mr,sort_order from categories order by sort_order")
  .all()
  .map((c) => [c.id, c.en, c.mr, c.sort_order]);
const items = db
  .prepare(
    "select id,category_id,en,mr,price,price_display,portion,image_url,display_image_url,available from products order by category_id,sort_order"
  )
  .all()
  // [ext_id, name, name_mr, price, price_display, portion, image, available, category_ext_id]
  .map((p) => [
    p.id, p.en, p.mr, p.price, p.price_display, p.portion,
    p.image_url || p.display_image_url || null, p.available ? 1 : 0, p.category_id,
  ]);
const q = (v) => JSON.stringify(v).replace(/'/g, "''");

const sql = `insert into public.menu_categories(external_id,name,name_mr,sort_order,is_active)
select c->>0,c->>1,c->>2,(c->>3)::int,true from jsonb_array_elements('${q(cats)}'::jsonb) c
on conflict (external_id) do nothing;
insert into public.menu_items(external_id,category_id,name,name_mr,price,price_display,portion,is_mrp,display_image_path,dietary_type,is_available)
select i->>0,mc.id,i->>1,i->>2,coalesce((i->>3)::numeric,0),i->>4,nullif(i->>5,''),(i->>3) is null,i->>6,'Veg',(i->>7)='1'
from jsonb_array_elements('${q(items)}'::jsonb) i
join public.menu_categories mc on mc.external_id = i->>8
on conflict (external_id) do nothing;`;
fs.writeFileSync("seed.sql", sql);
console.log(cats.length, items.length, sql.length);
