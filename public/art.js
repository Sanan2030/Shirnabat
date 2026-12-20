// Məhsul koduna görə çəkilən yerli vektor illüstrasiyaları.
function pastry(code) {
  const dots = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  const ellipse = (x, y, a, b, c) =>
    `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"/>`;
  const berry = (x, y, angle) => `<g transform="translate(${x} ${y}) rotate(${angle})">
    <path fill="#b82c3c" d="M0 11C-24 6-18-16-6-12Q0-14 6-12C22-17 19 3 0 11Z"/>
    <path fill="#f95147" d="M0 8C-15 1-17-12-6-10Q11-14 8-4Z"/>
    <path fill="#3c673e" d="M0-11Q-6-21-13-17L-7-12L-14-9L-4-9L1-4L3-10L13-12L6-14L7-20Z"/>
    <path stroke="#ffe39a" stroke-width="2" stroke-linecap="round" d="M-8-5v1M-3 1v1M4-5v1"/>
  </g>`;
  let body = "";
  if (["berry", "honey", "choco"].includes(code)) {
    const chocolate = code === "choco", honey = code === "honey";
    const [icing, sponge, filling, shade] = chocolate
      ? ["#603329","#46231f","#b36043","#391e20"]
      : honey ? ["#edab54","#b96425","#fff0c8","#c07b35"] : ["#fffae9","#e59a50","#f59188","#f3c6b9"];
    const layers = honey ? 8 : 5;
    body += `<path fill="${shade}" d="M69 78v66a91 29 0 0 0 182 0V78Z"/>`;
    body += dots(layers, i => {
      const y = 136 - i * 53 / (layers-1);
      return `<path fill="${i%2 ? filling : sponge}" d="M69 ${y}a91 29 0 0 0 182 0v9a91 29 0 0 1-182 0Z"/>`;
    });
    body += `<path fill="${icing}" d="M69 75v19q5 15 12 4q8-8 18 14q7 9 14-1q6-9 13 4q6 18 15 0q6-7 15-3q15 13 24-1q9-8 18 1q11 11 16-6q5-13 15-5q11 9 14-8l8-12V73Z"/>`;
    body += ellipse(160,76,91,29,icing);
    body += `<path fill="#492117" opacity=".14" d="M251 76v68q-5 20-62 27v-68q57-9 62-27Z"/>`;
    if (honey) {
      body += dots(100,i=>ellipse(160+Math.sin(i*2.3)*(i%7)*12,76+Math.cos(i*2.3)*(i%7)*4,2,1,i%2?"#b86825":"#ffe4a0"));
      body += `<path fill="#994c20" d="M136 75l21-33l37 23l-14 15Z"/><path fill="#ffcb50" d="M136 75l20-34l12 30Z"/>`;
    } else {
      body += dots(10,i=>{
        const a = i*Math.PI/5;
        const x = 160+68*Math.cos(a), y = 73+19*Math.sin(a);
        return `<g transform="translate(${x} ${y})"><path d="M-14 0q-3-7 6-13l9-11Q20-6 13 1Q0 10-14 0Z" fill="${chocolate?"#975134":"#f8d7c3"}"/><path fill="${chocolate?"#d18254":"#fffef6"}" d="M-13 0q-6-7 15-24q-1 8 8 11L-5-5Z"/></g>`;
      });
      body += chocolate ? `<path fill="#301817" d="M134 75l-7-39l39 22l26-31l5 42Z"/><path fill="#85402e" d="M134 72l-7-36l13 9l20 25Z"/>` : berry(145,60,-18)+berry(181,66,16)+berry(157,78,8);
    }
  } else if (code==="pakhlava") {
    const piece = (x,y) => `<g transform="translate(${x} ${y})">
      ${dots(7, i=>`<path fill="${["#aa541d","#ffc064","#834326"][i%3]}" d="M-60 ${24-i*4}l57 32 66-31v-5l-66-32-57 32Z"/>`)}
      <path fill="#ed8f28" stroke="#ffdc80" stroke-width="2" d="M-60 0l57 31 66-31-57-32Z"/>
      <path fill="#ffbf43" d="M-55-1l62-27 35 17-56 33Z"/>
      <path fill="#803f1d" d="M-18 5Q-12-13 17-4Q5 12-18 5Z"/><path d="M-13 4L12-4" stroke="#da9941" stroke-width="3"/></g>`;
    body = piece(160,64)+piece(96,101)+piece(224,103)+piece(159,80);
  } else {
    body = dots(3,i=>{
      const x=[120,207,142][i],y=[88,108,129][i];
      if(code==="badam")return `<g transform="translate(${x} ${y}) rotate(${i*25-28})">
        <path fill="#bb7344" d="M-63 15Q0 63 63 15Q35-85-63 15Z"/>
        <path fill="#f4d4a0" stroke="#fce6bf" stroke-width="5" d="M-63 8Q0 54 63 8Q10-93-63 8Z"/>
        ${dots(10,j=>`<path transform="translate(${j*10-46} ${j<5?20-j*6:-7+(j-5)*6})" d="M-4-6l4 4l4-4m-8 7l4 4l4-4" stroke="#cf945c" stroke-width="2" fill="none"/>`)}</g>`;
      return `<g transform="translate(${x} ${y}) rotate(${i*23-20})">${ellipse(0,5,59,37,"#9f5129")}${ellipse(0,0,59,37,"#dc8d40")}
        ${ellipse(0,-4,55,32,"#f2b566")}${dots(16,j=>ellipse(Math.cos(j*2.4)*(22+j),Math.sin(j*2.4)*22-4,4,3,j%2?"#743423":"#bf7338"))}
        <path fill="#9c5224" d="M-14-6Q-12-21 0-11Q16-19 13-6Q12 8 0 4Q-14 8-14-6Z"/></g>`;
    });
  }
  return `<svg viewBox="0 0 320 206" role="img" aria-label="Şirniyyat illüstrasiyası" xmlns="http://www.w3.org/2000/svg">
    ${ellipse(164,153,126,36,"#58201912")}${ellipse(160,147,125,36,"#fffaf1")}
    <ellipse cx="160" cy="147" rx="113" ry="30" fill="none" stroke="#ceab85"/>${body}</svg>`;
}
