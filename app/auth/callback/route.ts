import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
export async function GET(request:NextRequest){
 const code=request.nextUrl.searchParams.get("code"), next=request.nextUrl.searchParams.get("next")??"/ar";
 if(code&&process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY){
  const response=NextResponse.redirect(new URL(next,request.url));
  const supabase=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{cookies:{getAll:()=>request.cookies.getAll(),setAll:items=>items.forEach(({name,value,options})=>response.cookies.set(name,value,options))}});
  const {error}=await supabase.auth.exchangeCodeForSession(code);
  if(!error)return response;
 }
 return NextResponse.redirect(new URL("/ar/login?error=auth_callback",request.url));
}