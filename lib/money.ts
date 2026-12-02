// Server (Node) va brauzer Intl natijalari farq qiladi ("5 000 000" va "5,000,000"),
// bu React hydration xatosiga olib keladi. Shu sababli formatlash qo'lda, bir xil bajariladi.
export function money(n:number){const sign=n<0?'−':'';const digits=String(Math.trunc(Math.abs(n)));return sign+digits.replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' so‘m'}
