import {test,expect} from '@playwright/test';
test('maker signs in, creates synthetic evidence and cannot see audit section',async({page})=>{
 await page.goto('/');await page.getByLabel('Email',{exact:true}).fill('maker@ayush-demo.invalid');await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);const signedIn=page.waitForResponse(r=>r.url().includes('/api/v1/auth/login')&&r.status()===200);await page.getByRole('button',{name:'Sign in'}).click();const {token}=await (await signedIn).json();
 await expect(page.getByRole('heading',{name:'Facility overview'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Audit',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Evidence',exact:true}).click();
 await page.getByLabel('Demo evidence text').fill('Playwright synthetic document '+Date.now());
 await page.getByRole('button',{name:'Save evidence'}).click();
 await expect(page.getByRole('status')).toContainText('Evidence captured');
 await page.getByRole('button',{name:'Sign out'}).click();await expect(page.getByRole('button',{name:'Sign in'})).toBeVisible();
 const revoked=await page.request.get('http://localhost:3001/api/v1/sites',{headers:{Authorization:'Bearer '+token}});expect(revoked.status()).toBe(401);
});
