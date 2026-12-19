import {test,expect} from '@playwright/test';
async function login(page:import('@playwright/test').Page,email:string,password:string){await page.goto('/');await page.getByLabel('Email',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill(password);await page.getByRole('button',{name:'Sign in'}).click()}
test('tenant administrator downloads and validates own backup and can copy installation commands',async({page})=>{
 await login(page,'admin@ayush-demo.invalid',process.env.DEMO_PASSWORD!);
 await page.getByRole('button',{name:'Administration',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Tenant scoped backup'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Download full archive'})).toHaveCount(0);
 const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download tenant archive'}).click()]);
 await page.getByLabel('Upload snapshot').setInputFiles((await download.path())!);
 await expect(page.getByText('Validated archive',{exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Restore to empty recovery database'})).toHaveCount(0);
 await page.getByRole('button',{name:'Install & run'}).click();
 await expect(page.getByText('git clone --branch feature/g07-release-assurance',{exact:false})).toBeVisible();
 await page.getByLabel('Operating system').selectOption('Windows PowerShell');
 await expect(page.getByText('Copy-Item .env.example .env',{exact:true})).toBeVisible();
 // G08A.1: IT guide auto-navigates only authorised administration screens.
 await page.getByRole('button',{name:'User Journeys',exact:true}).click();
 await page.getByRole('button',{name:/Review available backup scopes/}).click();
 await expect(page.locator('[data-tour="admin-backup-scope"]')).toHaveClass(/journey-highlight/);
 await page.getByRole('button',{name:'Next step',exact:true}).click();
 await expect(page.locator('[data-tour="admin-command-guide"]')).toHaveClass(/journey-highlight/);
 await expect(page.getByRole('heading',{name:'Install & run',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Exit guide'}).click();
 // Admin has a second empty test site. Its scoped headline dataset must not inherit site-01.
 await page.getByLabel('Facility',{exact:true}).selectOption('site-02');
 await page.getByRole('button',{name:'Control Tower',exact:true}).click();
 await expect(page.locator('[data-tour="tower-operations"]').getByText('0.000 kg',{exact:true})).toHaveCount(3);
 await expect(page.locator('[data-tour="tower-sync"]').getByText('NOT CONNECTED',{exact:true})).toBeVisible();

});
test('barcode generator emits downloadable Code 128 PNG that decodes locally',async({page})=>{
 await login(page,'maker@ayush-demo.invalid',process.env.DEMO_PASSWORD!);
 await page.getByRole('button',{name:'Operations',exact:true}).click();
 await page.getByRole('button',{name:'Collections & trips',exact:true}).click();
 await page.getByRole('button',{name:'Generate barcode'}).click();
 const field=page.getByLabel('Unique demo barcode',{exact:true});
 const barcode=await field.inputValue();expect(barcode).toMatch(/^DEMO-[A-F0-9]{20}$/);
 const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download label PNG'}).click()]);
 await field.fill('');
 await page.getByLabel('Barcode image').setInputFiles({name:'label.png',mimeType:'image/png',buffer:await (await import('node:fs/promises')).readFile((await download.path())!)});
 await expect(field).toHaveValue(barcode);
 await expect(page.getByText('Barcode decoded: '+barcode,{exact:false})).toBeVisible();
});
