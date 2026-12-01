import '../website.css';
import {PREVIEW_DOCUMENTS,PREVIEW_POLICY_VERSION} from '../../../shared/legal/preview-documents.mjs';
export default function LegalPage(){const d=PREVIEW_DOCUMENTS.find(x=>x.kind==='privacy')!;return <div className="site"><main className="site-legal"><a href="/website">← Rasmiy sayt</a><h1>{d.title}</h1><p>Versiya: {PREVIEW_POLICY_VERSION}</p><p>{d.intro}</p>{d.sections.map(([title,body])=><section key={title}><h2>{title}</h2><p>{body}</p></section>)}</main></div>}
