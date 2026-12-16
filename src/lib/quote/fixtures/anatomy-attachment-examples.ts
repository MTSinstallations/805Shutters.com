/** Synthetic visual regression cases. No customer records or provider actions. */
const base = ['Material: Poly Composite', 'Color: 101_White', 'Hinge Color: Match', 'Louver Size: 3 1/2"', 'Shutter Type: Regular', 'Frame Type: VZ Small', 'Frame Sides: 4', 'Mount: IM'];
export const anatomyAttachmentExamples = [
  {id:'reported',label:'Reported shutter configuration',product:'Onyx Shutters',options:[...base,'Panel Config: R','Tilt Type: H3 - Hidden Tiltrod In Stile']},
  {id:'two-panel',label:'Two panels and hidden tilt',product:'Onyx Shutters',options:[...base,'Panel Config: LR','Tilt Type: Hidden Tilt','Split Tilt: No','Divider Rail: No','Astragal: Right']},
  {id:'front-tilt',label:'Front tilt and divider detail',product:'Norman Shutters',options:[...base,'Panel Config: LR','Tilt Type: Standard Tilt','Split Tilt: No','Divider Rail: Yes']},
  {id:'long',label:'Long descriptions',product:'Onyx Shutters',options:[...base.filter(o=>!/^Color:/.test(o)),'Color: A deliberately long finish description to exercise wrapping in compact contract cards','Panel Config: LLRR','Tilt Type: H3 - Hidden Tiltrod In Stile']},
  {id:'roller',label:'Roller control regression',product:'Roller Shades',options:['Fabric: Room Darkening','Color: White','Lift System: Continuous Cord Loop','Control Side: Right','Hem Bar: Fabric Covered']},
  {id:'laundry',label:'Laundry — one left panel, tilt bar',product:'Shutters',room:'Laundry',price:'$229.51',width:22.25,height:34.25,options:['Color: 100_Pure White','Hinge Color: Match','Panel Config: L','Panel Direction: L','Tilt Type: Tilt Bar','Louver Size: 3 1/2"','Frame Type: L Frame','Frame Sides: 4']},
  {id:'sundance-sheerview',label:'Sundance Sheerview — imported material identity',product:'Window treatment',room:'Window B',price:'$1,558.80',options:['Material: Sundance Sheerview - 2.5" vane, room darkening','Fabric: Granite (2.5" Room Darkening)','Fabric color: Granite','Operating system: Motorized','Motor: Rechargeable Motor with Wand','Mount type: Outside Mount']},
  {id:'standalone-roller',label:'Cordless roller with inside mount',product:'Roller Shades',options:['Fabric: Room Darkening','Color: White','Lift System: Cordless','Mount Type: Inside Mount','Valance: Cassette','Hem Bar: Fabric Covered']},
] as const;
