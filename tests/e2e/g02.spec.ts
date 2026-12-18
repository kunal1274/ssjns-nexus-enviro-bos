import {test,expect} from '@playwright/test';
test('project maker views real financials and records a project milestone',async({page})=>{
 await page.goto('/');await page.getByLabel('Email',{exact:true}).fill('maker@ayush-demo.invalid');await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);await page.getByRole('button',{name:'Sign in'}).click();
 await page.getByRole('button',{name:'Projects',exact:true}).click();
 await page.getByLabel('Project',{exact:true}).selectOption('ayush-demo-demo-expansion');
 await expect(page.getByText('Budget exposure',{exact:true})).toBeVisible();
 await expect(page.getByText('₹4,00,00,000.00',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'WBS & schedule'}).click();
 const code='PW-'+Date.now();await page.getByLabel('WBS code').fill(code);await page.getByLabel('Work package name').fill('Synthetic browser milestone');await page.getByLabel('Owner',{exact:true}).fill('Demo owner');await page.getByLabel('Due date').fill('2027-12-31');await page.getByRole('button',{name:'Add work package'}).click();
 await expect(page.getByRole('status')).toContainText('Work package created');
 await expect(page.getByRole('cell',{name:code,exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Readiness',exact:true}).click();await expect(page.getByRole('heading',{name:'Actual authorised capacity'})).toBeVisible();await expect(page.getByText('Unknown',{exact:true}).first()).toBeVisible();
});
