"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isLocale } from "@/lib/marketplace";
export async function markNotificationReadAction(formData:FormData){
 const raw=String(formData.get("locale")??"");if(!isLocale(raw))redirect("/ar");
 const locale=raw,id=String(formData.get("notificationId")??"");if(!/^[0-9a-f-]{36}$/i.test(id))redirect("/"+locale+"/notifications");
 const supabase=await createClient();if(!supabase)redirect("/"+locale+"/login");
 const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/"+locale+"/login");
 await supabase.from("notifications").update({read_at:new Date().toISOString()}).eq("id",id).eq("user_id",user.id).is("read_at",null);
 revalidatePath("/"+locale+"/notifications");
}
