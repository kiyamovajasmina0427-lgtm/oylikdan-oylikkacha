import type { Metadata } from 'next'; import './globals.css';
export const metadata:Metadata={title:'OYLIK+ | Oylikdan Oylikkacha',description:'Shaxsiy va oilaviy budjet'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="uz"><body>{children}</body></html>}