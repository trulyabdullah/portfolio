export const palette = [
  ['Ink','#1e2d47'],['Blue','#3458cc'],['Sky','#80cbff'],['Leaf','#27936c'],
  ['Sun','#ffcf51'],['Coral','#f26c50'],['Plum','#a04789'],['Paper','#fffef7'],
] as const;
export const reactions = ['useful','clever','inspiring'] as const;
export type Reaction = typeof reactions[number];
export type Totals = Record<Reaction,number>;
export type Pixel = {x:number;y:number;color:number};
export type Contribution = {code:string;total:number};
export type Entry = {alias:string|null;body:string;answer?:string;created_at:number};
export type Feed = {items:Entry[];next:string|null};
export const actions = {
  guest:'guest_post',ama:'ask_question',feedback:'private_feedback',
  pixels:'place_pixel',map:'share_country',reactions:'react_project',
};
