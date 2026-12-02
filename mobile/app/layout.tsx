import type {Metadata,Viewport} from 'next';
import '../../shared/ui/brand.css';
import '../../shared/ui/design.css';
import './mobile.css';
export const metadata:Metadata={title:'Fintak DEMO',description:'Synthetic offline financial demo',robots:{index:false,follow:false}};
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="uz"><body>{children}</body></html>}
