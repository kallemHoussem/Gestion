"use client";
import {FormEvent,useState} from "react";
import Link from "next/link";
import {useParams,useRouter} from "next/navigation";
import {createClient} from "@/lib/supabase/client";
import {isLocale,copy} from "@/lib/marketplace";
import {safeAuthRedirect} from "@/lib/auth-redirect.mjs";

export default function LoginPage(){
 const params=useParams<{locale:string}>(),locale=isLocale(params.locale)?params.locale:"ar",t=copy[locale],router=useRouter();
 const [mode,setMode]=useState<"login"|"signup">("login"),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[fullName,setFullName]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const getSafeNext=()=>safeAuthRedirect(new URLSearchParams(window.location.search).get("next"),locale);
 async function signInWithGoogle(){
  setBusy(true);setMessage("");
  try{
   const {error}=await createClient().auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.origin+"/auth/callback?next="+encodeURIComponent(getSafeNext()),queryParams:{access_type:"offline",prompt:"select_account"}}});
   if(error)throw error;
  }catch(err){setMessage(err instanceof Error?err.message:"Une erreur est survenue.");setBusy(false);}
 }
 async function submit(e:FormEvent){
  e.preventDefault();setBusy(true);setMessage("");
  try{
   const sb=createClient(),result=mode==="login"?await sb.auth.signInWithPassword({email,password}):await sb.auth.signUp({email,password,options:{data:{full_name:fullName,locale}}});
   if(result.error)throw result.error;
   if(mode==="signup"&&!result.data.session)setMessage(locale==="ar"?"ثبتنا تسجيلك. تفقد بريدك لتأكيد الحساب.":"Inscription reçue. Vérifiez votre e-mail.");
   else router.push(getSafeNext());
  }catch(err){setMessage(err instanceof Error?err.message:"Une erreur est survenue.");}
  finally{setBusy(false);}
 }
 const googleLabel=locale==="ar"?"المواصلة بحساب Google":locale==="fr"?"Continuer avec Google":"Continue with Google";
 return <main className="auth-shell"><Link href={"/"+locale} className="back-home">← {locale==="ar"?"الرجوع للسوق":"Back to marketplace"}</Link><section className="auth-card"><Link className="brand auth-brand" href={"/"+locale}><span className="brand-mark">ج</span><span>{t.brand}<small>MARKETPLACE</small></span></Link><span className="section-kicker">WELCOME TO JIBLI</span><h1>{mode==="login"?(locale==="ar"?"مرحبا بعودتك":"Welcome back"):(locale==="ar"?"اعمل حساب جديد":"Create your account")}</h1><p>{locale==="ar"?"ادخل لحسابك واكتشف المتاجر والمنتجات المحلية.":"Connect to discover local shops and products."}</p><button type="button" className="button button-dark auth-submit google-auth" disabled={busy} onClick={signInWithGoogle}><span className="google-g">G</span>{busy?"…":googleLabel}</button><div className="auth-divider"><span>{locale==="ar"?"أو بالبريد الإلكتروني":locale==="fr"?"ou par e-mail":"or use email"}</span></div><form onSubmit={submit}>{mode==="signup"&&<label>{locale==="ar"?"الاسم الكامل":"Full name"}<input required value={fullName} onChange={e=>setFullName(e.target.value)} autoComplete="name"/></label>}<label>Email<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/></label><label>{locale==="ar"?"كلمة السر":"Password"}<input required type="password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==="login"?"current-password":"new-password"}/></label><button className="button button-dark auth-submit" disabled={busy}>{busy?"…":mode==="login"?t.login:(locale==="ar"?"إنشاء حساب":"Create account")}</button></form>{message&&<p className="auth-message" role="status">{message}</p>}<button className="mode-switch" onClick={()=>{setMode(mode==="login"?"signup":"login");setMessage("");}}>{mode==="login"?(locale==="ar"?"ما عندكش حساب؟ اعمل واحد":"New here? Create an account"):(locale==="ar"?"عندك حساب؟ ادخل":"Already registered? Log in")}</button><p className="auth-foot">Your account is protected by Supabase Auth.</p></section></main>;
}
