import { requireAdmin } from '@/lib/admin-auth';
import { ProductsManager } from '@/components/admin/ProductsManager';
import type { Brand, Category } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminProdutosPage() {
  const { supabase } = await requireAdmin();

  const [{ data: productsRaw }, { data: categoriesData }, { data: brandsData }] = await Promise.all([
    supabase
      .from('products')
      .select('id, nome, brand_id, category_id, tamanho, foto_url, search_text, brand:brands(nome), category:categories(nome)')
      .order('nome', { ascending: true }),
    supabase.from('categories').select('id, nome').order('nome', { ascending: true }),
    supabase.from('brands').select('id, nome').order('nome', { ascending: true }),
  ]);

  const products = (productsRaw ?? []).map((p) => {
    const brand = Array.isArray(p.brand) ? p.brand[0] : p.brand;
    const category = Array.isArray(p.category) ? p.category[0] : p.category;
    return {
      id: p.id,
      nome: p.nome,
      brand_id: p.brand_id,
      category_id: p.category_id,
      tamanho: p.tamanho,
      foto_url: p.foto_url,
      search_text: p.search_text,
      brand_nome: brand?.nome ?? null,
      category_nome: category?.nome ?? null,
    };
  });

  return (
    <ProductsManager
      products={products}
      categories={(categoriesData ?? []) as Pick<Category, 'id' | 'nome'>[]}
      brands={(brandsData ?? []) as Brand[]}
    />
  );
}
