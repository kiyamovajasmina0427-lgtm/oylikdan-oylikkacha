// Read-only staging readiness requirements for the current schema and invariant SQL.
export const REQUIRED_TABLES=Object.freeze(["User","Session","Account","Verification","Workspace","Membership","BudgetProfile","LedgerEntry","PlannedFlow","FamilyInvite","SavingsGoal","TwoFactor","DemoIdentity","ConsentGrant","SecurityAudit","SecurityRateBucket","FinanceAccount","FinanceJournal","FinancePosting","FinanceCycle","FinancePlan","FinanceImport","StudentProtection","DemoNotice","DemoPayment","DemoPaymentJournal","DemoWebhookReceipt","DemoSubscription","DemoHelpRequest","DemoLessonProgress","DemoAdminGrant","PreviewAcceptance","MobilePreviewGrant"]);
export const REQUIRED_CONSTRAINTS=Object.freeze(["finance_posting_nonzero","finance_goal_target","finance_plan_state","finance_cycle_nonnegative","demo_payment_amount","demo_payment_state","demo_payment_balanced","demo_webhook_outcome","demo_subscription_plan","demo_help_state"]);
export const REQUIRED_TRIGGERS=Object.freeze(["finance_posting_immutable","finance_import_immutable","finance_account_guard","finance_journal_guard","finance_posting_guard","finance_journal_balanced","finance_legacy_profile_guard","finance_legacy_entry_guard","finance_legacy_plan_guard","finance_legacy_goal_guard","demo_payment_journal_immutable","demo_payment_guard","demo_payment_check","demo_payment_event_check","demo_webhook_consistency","demo_webhook_immutable"]);
export function preflightProblems(state,{database,requireTls=true}){
 const problems=[];
 if(state?.database!==database)problems.push('Unexpected database identity');
 if(state?.schema!=='public')problems.push('Unexpected database schema');
 if(requireTls&&state?.tls!==true)problems.push('Database connection is not TLS');
 for(const [label,required,actual] of [['table',REQUIRED_TABLES,state?.tables],['validated constraint',REQUIRED_CONSTRAINTS,state?.constraints],['enabled trigger',REQUIRED_TRIGGERS,state?.triggers]]){
  const names=new Set(Array.isArray(actual)?actual:[]);
  for(const name of required)if(!names.has(name))problems.push('Missing '+label+': '+name);
 }
 return problems;
}
export function smokeOrigin(value){
 try{
  const url=new URL(value);
  if(url.protocol!=='https:'||url.origin!==value||url.username||url.password||!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname)||url.hostname.endsWith('.localhost')||url.hostname.endsWith('.local')||url.hostname==='oylik-plus-s64z.onrender.com')return null;
  return url.origin
 }catch{return null}
}
