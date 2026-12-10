import { getAllProducts } from "@/lib/data/product";
import { mapProductWithVariants } from "@/lib/mappers/product";
import ProductHelper from "./productHelper";

export default async function ProductController() {
    const products = await getAllProducts();
    const mappedProducts = products.map(mapProductWithVariants);
    return <ProductHelper initialProducts={mappedProducts} />;
}