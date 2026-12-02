import type { Metadata } from 'next'; import '../shared/ui/brand.css';
import './globals.css'; import '../shared/ui/design.css';
export const metadata:Metadata={title:'Fintak | Shaxsiy va oilaviy moliya',description:'Shaxsiy va oilaviy budjet',manifest:'/manifest.webmanifest',icons:{icon:'/fintak-192.svg'},robots:{index:false,follow:false}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="uz"><body>{children}</body></html>}