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
 await expect(page.getByText('git clone --branch feature/g04-commercial-reporting',{exact:false})).toBeVisible();
 await page.getByLabel('Operating system').selectOption('Windows PowerShell');
 await expect(page.getByText('Copy-Item .env.example .env',{exact:true})).toBeVisible();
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
