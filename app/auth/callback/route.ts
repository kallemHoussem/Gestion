import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { safeAuthRedirect } from "@/lib/auth-redirect.mjs";

export async function GET(request:NextRequest){
 const requestedNext=request.nextUrl.searchParams.get("next");
 const requestedLocale=requestedNext?.split("/")[1]??"ar";
 const locale=requestedLocale==="fr"||requestedLocale==="en"||requestedLocale==="ar"?requestedLocale:"ar";
 const next=safeAuthRedirect(requestedNext,locale);
 if(process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY){
  const code=request.nextUrl.searchParams.get("code");
  if(code){
   const response=NextResponse.redirect(new URL(next,request.url));
   const supabase=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{cookies:{getAll:()=>request.cookies.getAll(),setAll:items=>items.forEach(({name,value,options})=>response.cookies.set(name,value,options))}});
   const {error}=await supabase.auth.exchangeCodeForSession(code);
   if(!error)return response;
  }
 }
 return NextResponse.redirect(new URL("/"+locale+"/login?error=auth_callback",request.url));
}
