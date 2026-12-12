export type PdfTextItem = { str:string; transform:number[] };
export type PdfPage = { width:number; items:PdfTextItem[] };
type Cell = {x:number;text:string};
type Line = {y:number;cells:Cell[]};
export type StatementRow = { date:string; valueDate:string|null; reference:string; description:string; type:string; currency:string; debit:number; credit:number; balance:number|null; page:number; isExchange:boolean };
export type CurrencyCheck = { currency:string; opening:number|null; closing:number|null; debit:number; credit:number; valid:boolean; };
export type YuhStatement = {account:string; rows:StatementRow[]; checks:CurrencyCheck[]; warnings:string[]};

function parseMoney(value:string):number|null {
  const normalized=value.trim().replace(/[’'\s]/g,'');
  if(!/^-?\d+(?:[.,]\d{2})$/.test(normalized)) return null;
  const negative=normalized.startsWith('-'), unsigned=normalized.replace('-','').replace(',','.');
  const [whole,decimal]=unsigned.split('.'); const cents=Number(whole)*100+Number(decimal);
  return Number.isSafeInteger(cents)?(negative?-cents:cents):null;
}
function parseDate(value:string):string|null {
  const match=value.trim().match(/^(\d{2})\.(\d{2})\.(\d{4})$/);if(!match)return null;
  const iso=`${match[3]}-${match[2]}-${match[1]}`, d=new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===iso?iso:null;
}
function linesFor(page:PdfPage):Line[] {
  const lines:Line[]=[];
  for(const item of page.items) {
    if(!item.str.trim()||!item.transform?.length)continue;
    const x=item.transform[4]*595/page.width,y=item.transform[5];
    let line=lines.find(l=>Math.abs(l.y-y)<2);if(!line){line={y,cells:[]};lines.push(line);}
    line.cells.push({x,text:item.str.trim()});
  }
  for(const line of lines)line.cells.sort((a,b)=>a.x-b.x);
  return lines.sort((a,b)=>b.y-a.y);
}
const joined=(line:Line,min=0,max=Infinity)=>line.cells.filter(c=>c.x>=min&&c.x<max).map(c=>c.text).join(' ').replace(/\s+/g,' ').trim();
function cellMoney(line:Line,min:number,max:number){const values=line.cells.filter(c=>c.x>=min&&c.x<max).map(c=>parseMoney(c.text)).filter((x):x is number=>x!==null);return values.length===1?values[0]:null;}
function descriptionOf(parts:string[],type:string){
  const useful=parts.map(x=>x.trim()).filter(Boolean).filter(x=>!/^x{2,}|^TWINT booking id|^CH\d{2}/i.test(x));
  return (useful[0]||type).slice(0,100);
}
export function parseYuhStatement(pages:PdfPage[]):YuhStatement {
  const lines=pages.map(linesFor), allText=lines.flat().map(l=>joined(l)).join(' ');
  if(!/yuh/i.test(allText)||!/Extrait de compte en (CHF|USD|EUR)/i.test(allText))throw new Error('This does not appear to be a supported French-language Yuh account statement.');
  const iban=allText.match(/\bCH\s*\d{2}(?:\s*[A-Z0-9]){17}\b/i)?.[0]?.replace(/\s/g,'').toUpperCase();
  if(!iban)throw new Error('Could not identify the account in this statement.');
  let currency='', pending:{line:Line;date:string;page:number;parts:string[]}|null=null;
  const rows:StatementRow[]=[], warnings:string[]=[], boundaries=new Map<string,{opening:number|null;closing:number|null}>();
  function finish(){
    if(!pending)return;const {line,date,page,parts}=pending;pending=null;
    const type=joined(line,75,220);const reference=joined(line,220,280).replace(/\s/g,'');
    const balance=cellMoney(line,500,600);
    if(/^Solde d['’]ouverture/i.test(type)){const b=boundaries.get(currency)??{opening:null,closing:null};b.opening=balance;boundaries.set(currency,b);return;}
    if(/^Solde de clôture/i.test(type)){const b=boundaries.get(currency)??{opening:null,closing:null};b.closing=balance;boundaries.set(currency,b);return;}
    const debit=cellMoney(line,280,345),credit=cellMoney(line,345,420);
    const valueDate=parseDate(joined(line,420,500));
    if(!currency||!/^\d+$/.test(reference)||(debit===null)===(credit===null)||!valueDate){warnings.push(`A transaction on page ${page} could not be read safely.`);return;}
    rows.push({date,valueDate,reference,description:descriptionOf(parts,type),type,currency,debit:debit??0,credit:credit??0,balance,page,isExchange:/change de devises/i.test(type)});
  }
  lines.forEach((pageLines,pageIndex)=>{
    for(const line of pageLines){
      const text=joined(line), section=text.match(/Extrait de compte en\s+([A-Z]{3})\b/i);
      if(section){finish();currency=section[1].toUpperCase();if(!['CHF','USD','EUR'].includes(currency))throw new Error(`The ${currency} section is not supported yet.`);continue;}
      if(!currency)continue;
      const date=parseDate(joined(line,0,70));
      if(date){finish();pending={line,date,page:pageIndex+1,parts:[]};continue;}
      if(pending){const info=joined(line,75,220);if(info && line.y>65 && !/^(DATE|INFORMATION|RÉFÉRENCE|DÉBIT|CRÉDIT|DATE VALEUR|SOLDE)/i.test(info))pending.parts.push(info);}
    }
  });
  finish();
  const currencies=new Set([...boundaries.keys(),...rows.map(r=>r.currency)]);
  const checks=[...currencies].map(curr=>{const b=boundaries.get(curr)??{opening:null,closing:null}, items=rows.filter(r=>r.currency===curr),debit=items.reduce((s,r)=>s+r.debit,0),credit=items.reduce((s,r)=>s+r.credit,0);return {currency:curr,...b,debit,credit,valid:b.opening!==null&&b.closing!==null&&b.opening+credit-debit===b.closing};});
  if(!rows.length)throw new Error('No transactions were found in this statement.');
  return {account:iban,rows,checks,warnings};
}

// Suggest a link only when the purchase, foreign credit, and CHF debit are each unique.
export function matchExchangeAmounts(rows:StatementRow[]) {
  const indexed=rows.map((row,index)=>({row,index}));
  const purchases=indexed.filter(({row})=>!row.isExchange&&row.currency!=='CHF'&&row.debit>0&&row.credit===0);
  const foreignExchanges=indexed.filter(({row})=>row.isExchange&&row.currency!=='CHF'&&row.credit>0&&row.debit===0);
  const chfExchanges=indexed.filter(({row})=>row.isExchange&&row.currency==='CHF'&&row.debit>0&&row.credit===0);
  return purchases.flatMap(purchase=>{
    const possible=foreignExchanges.filter(exchange=>exchange.row.currency===purchase.row.currency&&exchange.row.date===purchase.row.date&&exchange.row.credit===purchase.row.debit);
    if(possible.length!==1)return [];
    const foreign=possible[0];
    if(purchases.filter(p=>p.row.currency===foreign.row.currency&&p.row.date===foreign.row.date&&p.row.debit===foreign.row.credit).length!==1)return [];
    if(foreignExchanges.filter(e=>e.row.reference===foreign.row.reference).length!==1)return [];
    const chf=chfExchanges.filter(exchange=>exchange.row.reference===foreign.row.reference&&exchange.row.date===foreign.row.date);
    if(chf.length!==1)return [];
    return [{purchaseIndex:purchase.index,foreignExchangeIndex:foreign.index,chfExchangeIndex:chf[0].index,chfAmount:chf[0].row.debit}];
  });
}
