// Read-only staging readiness requirements for the current schema and invariant SQL.
export const REQUIRED_TABLES=Object.freeze(["User","Session","Account","Verification","Workspace","Membership","BudgetProfile","LedgerEntry","PlannedFlow","FamilyInvite","SavingsGoal","TwoFactor","DemoIdentity","ConsentGrant","SecurityAudit","SecurityRateBucket","FinanceAccount","FinanceJournal","FinancePosting","FinanceCycle","FinancePlan","FinanceImport","StudentProtection","DemoNotice","DemoPayment","DemoPaymentJournal","DemoWebhookReceipt","DemoSubscription","DemoHelpRequest","DemoLessonProgress","DemoAdminGrant","PreviewAcceptance","MobilePreviewGrant","LegacyFinanceReceipt"]);
export const REQUIRED_CONSTRAINTS=Object.freeze(["FinancePosting.finance_posting_nonzero","FinanceAccount.finance_goal_target","FinancePlan.finance_plan_state","FinanceCycle.finance_cycle_nonnegative","DemoPayment.demo_payment_amount","DemoPayment.demo_payment_state","DemoPaymentJournal.demo_payment_balanced","DemoWebhookReceipt.demo_webhook_outcome","DemoSubscription.demo_subscription_plan","DemoHelpRequest.demo_help_state"]);
export const REQUIRED_TRIGGERS=Object.freeze(["FinancePosting.finance_posting_immutable.public.oylik_immutable.immediate","FinanceImport.finance_import_immutable.public.oylik_immutable.immediate","FinanceAccount.finance_account_guard.public.oylik_account_guard.immediate","FinanceJournal.finance_journal_guard.public.oylik_journal_guard.immediate","FinancePosting.finance_posting_guard.public.oylik_posting_guard.immediate","FinanceJournal.finance_journal_balanced.public.oylik_journal_check.deferred","BudgetProfile.finance_legacy_profile_guard.public.oylik_legacy_guard.immediate","LedgerEntry.finance_legacy_entry_guard.public.oylik_legacy_guard.immediate","PlannedFlow.finance_legacy_plan_guard.public.oylik_legacy_guard.immediate","SavingsGoal.finance_legacy_goal_guard.public.oylik_legacy_guard.immediate","DemoPaymentJournal.demo_payment_journal_immutable.public.oylik_immutable.immediate","DemoPayment.demo_payment_guard.public.oylik_demo_payment_guard.immediate","DemoPayment.demo_payment_check.public.oylik_demo_payment_check.deferred","DemoPaymentJournal.demo_payment_event_check.public.oylik_demo_payment_check.deferred","DemoWebhookReceipt.demo_webhook_consistency.public.oylik_webhook_check.deferred","DemoWebhookReceipt.demo_webhook_immutable.public.oylik_immutable.immediate"]);
export const REQUIRED_UNIQUE_INDEXES=Object.freeze(['DemoWebhookReceipt.demo_webhook_one_final.paymentId']);
export function preflightProblems(state,{database,requireTls=true}){
 const problems=[];
 if(state?.database!==database)problems.push('Unexpected database identity');
 if(state?.schema!=='public')problems.push('Unexpected database schema');
 if(requireTls&&state?.tls!==true)problems.push('Database connection is not TLS');
 for(const [label,required,actual] of [['table',REQUIRED_TABLES,state?.tables],['validated constraint',REQUIRED_CONSTRAINTS,state?.constraints],['enabled trigger',REQUIRED_TRIGGERS,state?.triggers],['valid unique index',REQUIRED_UNIQUE_INDEXES,state?.indexes]]){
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
