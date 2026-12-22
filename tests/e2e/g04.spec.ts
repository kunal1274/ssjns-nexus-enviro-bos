import {test,expect} from '@playwright/test';
const historicalYear=new Date().getUTCFullYear()-1;
async function login(page:import('@playwright/test').Page,email:string){await page.goto('/');await page.getByLabel('Email',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);await page.getByRole('button',{name:'Sign in'}).click()}
test('commercial journey highlights contract source and reconciles saved invoice',async({page})=>{
 await login(page,'maker@ayush-demo.invalid');
 await page.getByRole('button',{name:'User Journeys',exact:true}).click();
 await page.getByRole('button',{name:/Preview contract charges/}).click();
 await expect(page.locator('[data-tour="finance-preview"]')).toHaveClass(/journey-highlight/);
 await page.getByLabel('Service contract').selectOption('ayush-demo-g04-kg');
 await page.getByLabel('Billing month (UTC)').fill(historicalYear+'-06');
 await page.getByRole('button',{name:'Preview billable sources'}).click();
 // REST tests have already created the historical draft; verify no duplicate source remains.
 await expect(page.getByRole('heading',{name:'Already allocated to a draft'})).toBeVisible();
 await page.getByRole('button',{name:'Open draft',exact:true}).click();
 await expect(page.getByText('DEMONSTRATION ONLY · NOT A TAX INVOICE')).toBeVisible();
 await expect(page.locator('[data-tour="finance-detail"]')).toContainText('₹100.00');
});
test('annual reporting surfaces missing evidence and reviewed historical dataset',async({page})=>{
 await login(page,'reviewer@ayush-demo.invalid');
 await page.getByRole('button',{name:'Reports',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Scoped obligations and exceptions'})).toBeVisible();
 await page.getByLabel('Filter status').selectOption('UNKNOWN');
 await expect(page.getByText('No scoped permit recorded.',{exact:false}).first()).toBeVisible();
 await page.getByRole('button',{name:'Annual working paper',exact:true}).click();
 await page.getByLabel('Calendar year (UTC)').fill(String(historicalYear));
 await page.getByRole('button',{name:'Reconcile annual sources'}).click();
 await expect(page.getByText('YEAR SPECIFIC ACCEPTED COVERAGE MISSING')).toBeVisible();
 await page.getByLabel('Accepted dataset coverage evidence').selectOption('ayush-demo-g04-coverage');
 await page.getByRole('button',{name:'Reconcile annual sources'}).click();
 await expect(page.getByText('Synthetic operational dataset is eligible',{exact:false})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Reconciled dataset · '+historicalYear})).toBeVisible();
 await page.getByRole('button',{name:'Report register',exact:true}).click();
 await page.getByLabel('Report version').selectOption({index:1});
 await page.getByRole('button',{name:'Annual working paper',exact:true}).click();
 const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download working paper'}).click()]);
 const data=JSON.parse(await (await import('node:fs/promises')).readFile((await download.path())!,'utf8'));
 expect(data.reportVersion).toBeNull();expect(data.review).toBeNull();expect(data.submissionStatus).toBe('NOT_SUBMITTED');
});
