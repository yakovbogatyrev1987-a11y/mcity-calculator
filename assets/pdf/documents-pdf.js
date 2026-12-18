/* PDF строится из тех же блоков и полей, что Word. Браузерные дата и URL в него не попадают. */
function buildPdfDefinition(){
  const mm=n=>n*72/25.4;
  const width=mm(210-25-15);
  const blocks=buildBlocks(),content=[];
  const short=sigCellsShort('_________________');
  const lineStack=(lines,size)=>lines.map(l=>({text:l.t||'\u00a0',bold:!!l.b,fontSize:size,margin:[0,0,0,1]}));
  const signatures=(left,right,size=11)=>({
    table:{widths:[width/2-8,width/2-8],dontBreakRows:true,
      body:[[{stack:lineStack(left,size)},{stack:lineStack(right,size)}]]},
    layout:{hLineWidth:()=>0,vLineWidth:()=>0,paddingLeft:()=>0,paddingRight:()=>8,paddingTop:()=>0,paddingBottom:()=>0},
    margin:[0,4,0,0]
  });
  const table=(body,ratios)=>({
    table:{widths:ratios.map(r=>(width-8*ratios.length-0.5*(ratios.length+1))*r),body:body},
    layout:{hLineWidth:()=>0.5,vLineWidth:()=>0.5,paddingLeft:()=>4,paddingRight:()=>4,paddingTop:()=>3,paddingBottom:()=>3},
    margin:[0,4,0,4]
  });
  let newPage=false;
  for(let i=0;i<blocks.length;i++){
    const b=blocks[i],t=b[0];let node;
    if(t==='pagebreak'){newPage=true;continue;}
    if(t==='title')node={text:b[1],alignment:'center',bold:true,fontSize:14,margin:[0,0,0,2]};
    else if(t==='sub')node={text:b[1],alignment:'center',fontSize:12,margin:[0,0,0,7]};
    else if(t==='citydate')node={columns:[{text:b[1]},{text:b[2],alignment:'right'}],margin:[0,8,0,8]};
    else if(t==='h'){
      node={text:b[1],alignment:'center',bold:true,margin:[0,8,0,5],headlineLevel:1};
      if(blocks[i+1]&&blocks[i+1][0]==='sigtable'){
        const sig=blocks[++i];
        node={unbreakable:true,stack:[node,signatures(sig[1],sig[2])]};
      }
    }
    else if(t==='p')node={text:b[1],alignment:'justify',margin:[0,0,0,4]};
    else if(t==='apphdr')node={text:b[1],alignment:'right',margin:[0,0,0,1]};
    else if(t==='center'){
      node={text:b[1],alignment:'center',bold:true,margin:[0,5,0,4],headlineLevel:1};
      if(blocks[i+1]&&blocks[i+1][0]==='sigtable'){
        const sig=blocks[++i];
        node={unbreakable:true,stack:[node,signatures(sig[1],sig[2])]};
      }
    }
    else if(t==='kvtable')node=table(b[1].map(r=>r.map(s=>({text:String(s||'\u00a0'),alignment:'center'}))),[0.4,0.6]);
    else if(t==='btable'){
      const total=b[1].reduce((s,n)=>s+n,0);
      node=table(b[2].map(row=>row.map(c=>({text:c.t||'\u00a0',bold:!!c.b,alignment:c.a==='c'?'center':c.a==='r'?'right':'left'}))),b[1].map(n=>n/total));
    }
    else if(t==='sigtable')node=signatures(b[1],b[2]);
    if(!node)throw new Error('Неизвестный блок документа: '+t);
    if(newPage){node.pageBreak='before';newPage=false;}
    content.push(node);
  }
  // Высота резерва учитывает переносы длинных наименований в обеих колонках колонтитула.
  const footerLines=Math.max(...short.map(lines=>lines.reduce((n,l)=>n+Math.max(1,Math.ceil(l.t.length/52)),0)));
  const footerSpace=Math.max(mm(32),footerLines*10+mm(12));
  return {
    pageSize:'A4',pageMargins:[mm(25),mm(16),mm(15),footerSpace],
    defaultStyle:{font:'McitySerif',fontSize:11,lineHeight:1.15,color:'#000000'},
    info:{title:(S.mode==='prilozhenie'?'Приложение к договору № ':'Договор № ')+$('docNum').value.trim(),author:'M-CITY'},
    content:content,
    footer:()=>({margin:[mm(25),mm(7),mm(15),0],stack:[
      {canvas:[{type:'line',x1:0,y1:0,x2:width,y2:0,lineWidth:0.5,lineColor:'#999999'}]},
      signatures(short[0],short[1],8)
    ]}),
    pageBreakBefore:(node,following)=>node.headlineLevel===1&&following.length===0
  };
}

function createPdfBlob(){
  return new Promise((resolve,reject)=>{
    try{
      if(typeof pdfMake==='undefined')throw new Error('Не загрузился модуль PDF. Обновите страницу.');
      // Встроенные шрифты позволяют создавать PDF локально, без запросов за данными клиента.
      const stream=pdfMake.createPdf(buildPdfDefinition()).getStream(),chunks=[];
      stream.on('data',chunk=>chunks.push(chunk));
      stream.on('error',reject);
      stream.on('end',()=>resolve(new Blob(chunks,{type:'application/pdf'})));
      stream.end();
    }catch(e){reject(e);}
  });
}
