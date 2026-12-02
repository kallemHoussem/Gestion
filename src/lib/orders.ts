import { z } from "zod";
export const partnerOrderStatusSchema=z.enum(["pending","confirmed","preparing","ready_for_pickup","out_for_delivery","delivered","cancelled"]);
export type OrderStatus=z.infer<typeof partnerOrderStatusSchema>;
const transitions:Record<OrderStatus,readonly OrderStatus[]>={pending:["confirmed","cancelled"],confirmed:["preparing","cancelled"],preparing:["ready_for_pickup","cancelled"],ready_for_pickup:[],out_for_delivery:[],delivered:[],cancelled:[]};
export function canPartnerTransitionOrder(from:string,to:string):boolean{const a=partnerOrderStatusSchema.safeParse(from),b=partnerOrderStatusSchema.safeParse(to);return a.success&&b.success&&transitions[a.data].includes(b.data);}

export function canDriverTransitionOrder(from:string,to:string):boolean {
  const transitions:Record<OrderStatus,readonly OrderStatus[]> = {
    pending:[],confirmed:[],preparing:[],ready_for_pickup:["out_for_delivery"],
    out_for_delivery:["delivered"],delivered:[],cancelled:[]
  };
  const source=partnerOrderStatusSchema.safeParse(from),target=partnerOrderStatusSchema.safeParse(to);
  return source.success&&target.success&&transitions[source.data].includes(target.data);
}
