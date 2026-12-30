#let navy=rgb("192f47")
#let green=rgb("086960")
#let gray=rgb("516478")
#let pale=rgb("eaf5f2")
#let fog=rgb("f1f5f8")
#let rule=line(length:100%,stroke:0.6pt+rgb("b7c9cc"))
#let title(n,t)=block(sticky:true,above:18pt,below:14pt)[#text(17pt,green,weight:"bold")[#n　]#text(17pt,navy,weight:"bold",tracking:-0.25pt)[#t]]
#let sub(t)=block(sticky:true,above:20pt,below:11pt,text(12.6pt,navy,weight:"bold",t))
#let note(t)=block(above:6pt,below:7pt,text(9.2pt,gray,t))
#let tab(cols,..cells)=block(above:10pt,below:9pt)[
#set text(size:10.4pt)
#set par(leading:5pt)
#table(columns:cols,stroke:none,inset:(x:8pt,y:6pt),fill:(x,y)=>if y==0 {navy} else if calc.odd(y){fog} else {rgb("fafbfc")},..cells.pos().enumerate().map(((i,c))=> if i < cols.len(){text(white,weight:"bold",c)}else{c}))]
#let code(tag,caption,body)=block(width:100%,inset:(x:12pt,y:9pt),fill:fog,stroke:(left:2pt+green),above:8pt,below:8pt,breakable:false)[
#set text(11pt,navy)
#set par(leading:5pt,spacing:10pt)
#text(9.4pt,green,weight:"bold",tag)　#text(9pt,gray,caption)
#parbreak()
#body]
#let see(dest,t)=box(link(dest,text(9.2pt,green,weight:"bold")[〔#t〕]))
#let node(t,hi:false)=block(width:100%,height:30pt,radius:3pt,fill:if hi{green}else{white},stroke:if hi{none}else{0.65pt+rgb("b9c9d0")},align(center+horizon,text(9.7pt,if hi{white}else{navy},weight:"bold",t)))
#let arrow=text(green,weight:"bold")[→]
#let down=text(green,weight:"bold")[↓]
#let lane(a,b,c,d)=grid(columns:(1fr,19pt,1fr,19pt,1fr,19pt,1fr),align:center+horizon,a,arrow,b,arrow,c,arrow,d)
#let panel(b)=block(width:100%,fill:fog,inset:14pt,above:12pt,below:12pt,b)
#let meta(a,b)=block(above:7pt,below:7pt,grid(columns:(65pt,1fr),text(10.2pt,green,weight:"bold",a),text(10.2pt,b)))
#let hi(t)=box(fill:rgb("def4ed"),inset:(x:2pt,y:1.8pt),radius:1pt,text(green,weight:"bold",tracking:0.12pt,t))
#let fig(a,b)=block(sticky:true,above:21pt,below:10pt)[#text(9.5pt,green,weight:"bold")[#a]#h(9pt)#text(10.5pt,navy,weight:"bold")[#b]]
#let tag(t,fillc:white,ink:navy)=block(width:100%,height:32pt,radius:2pt,fill:fillc,align(center+horizon,text(9.6pt,ink,weight:"bold",t)))
#let own(t)=tag(t,fillc:green,ink:white)
#let shared(t)=tag(t,fillc:rgb("fce7c3"),ink:rgb("74470e"))

#let step-arrow=box(width:24pt,height:12pt)[
#place(top+left,line(start:(0pt,6pt),end:(22pt,6pt),stroke:1.45pt+navy))
#place(top+left,polygon(fill:navy,(16pt,1pt),(24pt,6pt),(16pt,11pt)))
]

#let transition(a,b,c,d)=grid(columns:(1fr,24pt,1.1fr,24pt,1.45fr,24pt,1fr),align:center+horizon,a,step-arrow,b,step-arrow,c,step-arrow,d)

// 합성 시계열: 1분 구간 10개, 0–50초. 데이터 변경 시 축도 변경한다.
#let chart(fixed,auto-series)=block(width:490pt,height:171pt,above:10pt,below:3pt,{
  assert(fixed.len()==10 and auto-series.len()==10)
  assert((fixed+auto-series).all(v=>v>=0 and v<=50))
  let px(i)=30pt+i*42pt
  let py(y)=143pt-y*2.65pt
  for y in range(0,51,step:10){
    place(top+left,dx:0pt,dy:py(y)-4pt,box(width:22pt,align(right,text(8.6pt,gray)[#y 초])))
    place(top+left,dx:px(0),dy:py(y),line(length:378pt,stroke:.5pt+rgb("d4dfe3")))
  }
  for i in range(10){
    place(top+left,dx:px(i)-20pt,dy:151pt,box(width:40pt,align(center,text(8.6pt,gray)[#i–#(i+1)분])))
  }
  for (arr,col,lab) in ((fixed,navy,"기준 구성"),(auto-series,green,"비교 구성")){
    for i in range(9){
      place(top+left,line(start:(px(i),py(arr.at(i))),end:(px(i+1),py(arr.at(i+1))),stroke:1.8pt+col))
    }
    for i in range(10){
      place(top+left,dx:px(i)-2.7pt,dy:py(arr.at(i))-2.7pt,circle(radius:2.7pt,fill:col,stroke:0.5pt+white))
    }
    place(top+left,dx:417pt,dy:py(arr.last())-5pt,text(9.5pt,col,weight:"bold",lab))
  }
})

// 프로젝트마다 독립된 작업·그림·표 번호와 머리말을 사용한다.
#let padded(n)=if n < 10 { "0"+str(n) } else { str(n) }
#let page-numbers()=context [#padded(counter(page).get().first()) / #padded(counter(page).final().first())]
#let task-no=counter("portfolio-task")
#let diagram-no=counter("portfolio-diagram")
#let table-no=counter("portfolio-table")
// 기존 호출과 호환되도록 person 인자는 유지한다. 작성자는 꼬리말에만 둔다.
#let chapter(name,person,body)={
  set page(header:context {
    let starts=query(metadata.where(value:"portfolio-start"))
    if not starts.any(m=>m.location().page()==here().page()) {
      text(11pt,gray,weight:"medium",name)
      v(3pt)
      rule
    }
  })
  set list(marker:text(black)[•],body-indent:9pt,spacing:8pt)
  metadata("portfolio-start")
  task-no.update(0)
  diagram-no.update(0)
  table-no.update(0)
  body
}
#let task(t,repeat:false)={
  if not repeat { task-no.step() }
  block(sticky:true,above:18pt,below:14pt)[
    #if not repeat { metadata((kind:"portfolio-task",name:t)) }
    #title(context padded(task-no.get().first()),t)
  ]
}
// 다음 프로젝트 경계까지 실제 작업 시작 위치에서 번호·제목·쪽을 읽는다.
#let work-index()=context {
  sub[주요 작업]
  for m in query(selector(metadata).after(here())) {
    let item=m.value
    if item=="portfolio-start" { break }
    if type(item)!=dictionary or item.at("kind",default:none)!="portfolio-task" { continue }
    let dest=m.location()
    block(width:100%,above:0pt,below:0pt,inset:(y:5pt),breakable:false,
      link(dest,grid(columns:(26pt,1fr,32pt),
        text(11pt,green,weight:"bold",padded(task-no.at(dest).first())),
        text(11pt,navy,item.name),
        align(right,text(10pt,gray,str(counter(page).at(dest).first())+"p"))))
    )
  }
}
#let illustration(t)={
  diagram-no.step()
  fig([그림 #context diagram-no.display("1")],t)
}
#let comparison(t)={
  table-no.step()
  fig([표 #context table-no.display("1")],t)
}
