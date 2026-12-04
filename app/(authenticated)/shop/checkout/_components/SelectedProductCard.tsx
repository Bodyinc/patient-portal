import { getDbMedicineImageSrc } from "@/lib/intake/medicine-image";

import MedicineProductImage from "../../../../onboarding/_components/MedicineProductImage";

import type { CheckoutProduct } from "./types";

export default function SelectedProductCard({ product }: { product: CheckoutProduct }) {
  const imageSrc = getDbMedicineImageSrc(product.imageSrc);

  return (
    <section className="w-full min-w-0 rounded-[24px] border border-[#E8EEED] bg-white">
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        <MedicineProductImage
          src={imageSrc}
          alt={product.name}
          squareSize={80}
          frameClassName="rounded-[14px] bg-[#E8EEED]"
        />
        <div className="min-w-0 flex-1">
          <p className="break-words text-lg font-medium tracking-[-0.3px] text-[#152A51] sm:text-[20px]">
            {product.name}
          </p>
          <p className="break-words text-sm text-[#152A51]/75">{product.description}</p>
        </div>
      </div>
    </section>
  );
}
