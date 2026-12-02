"use client";

import { useMemo, useState } from "react";
import { ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { createProductImagePath, productImageFileSchema, productImagePathsSchema } from "@/lib/partner";
import type { Locale } from "@/lib/marketplace";

const copy = {
  ar: { title:"صور المنتج", hint:"JPG أو PNG أو WebP أو AVIF · الحد الأقصى 5 ميغابايت للصورة · 10 صور", add:"إضافة صورة", remove:"حذف", limit:"وصلت للحد الأقصى: 10 صور.", invalid:"اختار صورة صالحة أقل من 5 ميغابايت.", uploaded:"تم رفع الصورة.", failed:"ما نجّمش نرفع الصورة. عاود حاول.", removed:"تحذفت الصورة.", removeFailed:"تحذفت من المنتج، أما تعذّر حذف الملف من التخزين." },
  fr: { title:"Images du produit", hint:"JPG, PNG, WebP ou AVIF · 5 Mo maximum par image · 10 images", add:"Ajouter une image", remove:"Supprimer", limit:"Limite de 10 images atteinte.", invalid:"Choisissez une image valide de moins de 5 Mo.", uploaded:"Image téléversée.", failed:"Échec du téléversement. Réessayez.", removed:"Image supprimée.", removeFailed:"Image retirée du produit, mais le fichier n'a pas pu être supprimé du stockage." },
  en: { title:"Product images", hint:"JPG, PNG, WebP or AVIF · 5 MB maximum per image · 10 images", add:"Add image", remove:"Remove", limit:"The 10-image limit has been reached.", invalid:"Choose a supported image smaller than 5 MB.", uploaded:"Image uploaded.", failed:"Upload failed. Please try again.", removed:"Image removed.", removeFailed:"Image was removed from the product, but the storage file could not be deleted." }
} as const;

export function ProductImageManager({ locale, storeId, productId, initialPaths }: {
  locale: Locale; storeId: string; productId: string; initialPaths: string[];
}) {
  const t = copy[locale];
  const supabase = useMemo(() => createClient(), []);
  const [paths, setPaths] = useState(initialPaths);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file || busy) return;
    if (paths.length >= 10) { setMessage(t.limit); return; }
    if (!productImageFileSchema.safeParse({ mimeType: file.type, size: file.size }).success) {
      setMessage(t.invalid); return;
    }

    setBusy(true);
    setMessage("");
    const path = createProductImagePath(storeId, productId, crypto.randomUUID(), file.type);
    try {
      const { error: uploadError } = await supabase.storage.from("marketplace-product-images").upload(path, file, {
        contentType: file.type, cacheControl: "3600", upsert: false
      });
      if (uploadError) throw uploadError;

      const nextPaths = [...paths, path];
      const validPaths = productImagePathsSchema.safeParse(nextPaths);
      if (!validPaths.success) {
        await supabase.storage.from("marketplace-product-images").remove([path]);
        throw new Error("Image limit exceeded.");
      }
      const { error: updateError } = await supabase.from("products").update({ image_paths: nextPaths })
        .eq("id", productId).eq("store_id", storeId);
      if (updateError) {
        await supabase.storage.from("marketplace-product-images").remove([path]);
        throw updateError;
      }
      setPaths(nextPaths);
      setMessage(t.uploaded);
    } catch {
      setMessage(t.failed);
    } finally {
      setBusy(false);
    }
  }

  async function remove(path: string) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    const nextPaths = paths.filter(item => item !== path);
    try {
      const { error: updateError } = await supabase.from("products").update({ image_paths: nextPaths })
        .eq("id", productId).eq("store_id", storeId);
      if (updateError) throw updateError;
      setPaths(nextPaths);
      const { error: removeError } = await supabase.storage.from("marketplace-product-images").remove([path]);
      setMessage(removeError ? t.removeFailed : t.removed);
    } catch {
      setMessage(t.failed);
    } finally {
      setBusy(false);
    }
  }

  return <section className="partner-images">
    <div className="partner-images-heading"><div><h4>{t.title} ({paths.length}/10)</h4><p>{t.hint}</p></div>
      <label className={"button button-light button-small partner-image-upload"+(busy||paths.length>=10?" is-disabled":"")}>
        {busy ? <LoaderCircle size={15} className="spin"/> : <ImagePlus size={15}/>} {t.add}
        <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={upload} disabled={busy||paths.length>=10}/>
      </label>
    </div>
    {paths.length>0 && <div className="partner-image-grid">{paths.map(path=>{
      const url=supabase.storage.from("marketplace-product-images").getPublicUrl(path).data.publicUrl;
      return <div className="partner-image-thumb" key={path}>
        {/* Supabase public bucket URL is already resolved; bypass Next's image optimizer. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={t.title}/>
        <button type="button" onClick={()=>remove(path)} disabled={busy} aria-label={t.remove}><Trash2 size={14}/></button>
      </div>;
    })}</div>}
    {message&&<p className="partner-feedback" role="status">{message}</p>}
  </section>;
}
