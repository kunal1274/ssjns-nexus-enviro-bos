import {test,expect} from '@playwright/test';
test('maker signs in, creates synthetic evidence and cannot see audit section',async({page},testInfo)=>{
 await page.goto('/');await page.setViewportSize({width:1440,height:900});await page.screenshot({path:testInfo.outputPath('ui-login.png'),animations:'disabled'});await page.getByLabel('Email',{exact:true}).fill('maker@ayush-demo.invalid');await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);const signedIn=page.waitForResponse(r=>r.url().includes('/api/v1/auth/login')&&r.status()===200);await page.getByRole('button',{name:'Sign in'}).click();const {token}=await (await signedIn).json();
 await expect(page.getByRole('heading',{name:'Facility overview'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Audit',exact:true})).toHaveCount(0);
 // G08A.1: exercise the real, scoped control tower in this already-authenticated browser.
 const headers={Authorization:'Bearer '+token},base='http://localhost:3001/api/v1/sites/';
 const summary=await page.request.get(base+'site-01/operations/control-tower?days=30',{headers});expect(summary.status()).toBe(200);
 const data=await summary.json();expect(data.days).toBe(30);expect(data.productionAuthorised).toBe(false);expect(data.regulatorSync).toEqual({mode:'NOT_CONNECTED',acknowledgedEvents:null,pendingEvents:null,failedEvents:null});
 expect(data.recordedCustomers).toBeGreaterThan(0);expect(data.collected.count).toBeGreaterThan(0);expect(data.receiptVarianceEvents).toBeGreaterThan(0);
 // Compare exact headline collected weight with source records on the small existing regression fixture.
 const sourceList=await (await page.request.get(base+'site-01/operations',{headers})).json();
 expect(sourceList.packages.length).toBeLessThan(100); // fixture, not a production list/aggregate guarantee
 const inWindow=sourceList.packages.filter((p:{collectedAt:string})=>p.collectedAt>=data.from&&p.collectedAt<=data.asOf);
 const grams=(v:string)=>{const [whole,frac='']=v.split('.');return BigInt(whole)*1000n+BigInt(frac.padEnd(3,'0'))};
 expect(data.collected.count).toBe(inWindow.length);expect(grams(data.collected.kg)).toBe(inWindow.reduce((n:bigint,p:{collectedKg:string})=>n+grams(p.collectedKg),0n));
 expect((await page.request.get(base+'site-01/operations/control-tower')).status()).toBe(401);

 expect((await page.request.get(base+'site-02/operations/control-tower',{headers})).status()).toBe(403);
 expect((await page.request.get(base+'site-01/operations/control-tower?days=90',{headers})).status()).toBe(400);
 await page.getByRole('button',{name:'Control Tower',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Owner command center'})).toBeVisible();
 await expect(page.locator('[data-tour="tower-operations"]').getByText(Number(data.collected.kg).toLocaleString('en-IN',{minimumFractionDigits:3,maximumFractionDigits:3})+' kg',{exact:true}).first()).toBeVisible();
 await expect(page.locator('[data-tour="tower-sync"]').getByText('NOT CONNECTED',{exact:true})).toBeVisible();
 // UI-only gate: visual evidence from authentic recorded fixture, no staged numbers.
 await expect(page.getByRole('button',{name:'Control Tower',exact:true})).toHaveAttribute('aria-current','page');
 await page.screenshot({path:testInfo.outputPath('ui-control-tower-desktop.png'),animations:'disabled',fullPage:true});
 await page.setViewportSize({width:390,height:844});
 await expect(page.getByRole('button',{name:/Workspace menu/})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.getByRole('button',{name:/Workspace menu/}).click();
 await expect(page.getByRole('button',{name:'Operations',exact:true})).toBeVisible();
 await page.getByRole('button',{name:/Workspace menu/}).click();
 await page.screenshot({path:testInfo.outputPath('ui-control-tower-mobile.png'),animations:'disabled',fullPage:true});
 await page.setViewportSize({width:1440,height:900});

 const windowResponse=page.waitForResponse(r=>r.url().includes('/operations/control-tower?days=7')&&r.ok());
 await page.getByLabel('Activity window').selectOption('7');expect((await (await windowResponse).json()).days).toBe(7);
 await page.getByRole('button',{name:'Facility expansion',exact:true}).click();
 await expect(page.getByLabel('Expansion project')).toHaveValue('ayush-demo-demo-expansion');
 const project=await (await page.request.get(base+'site-01/projects/ayush-demo-demo-expansion',{headers})).json();
 const actual=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(Number(project.summary.actual));
 await expect(page.locator('[data-tour="tower-expansion"]').getByText(actual,{exact:true}).first()).toBeVisible();
 await expect(page.locator('[data-tour="tower-readiness"]').getByText('Unknown',{exact:true})).toBeVisible();
 const currencyFits=()=>page.locator('[data-tour="tower-expansion"] .long-currency').evaluateAll(nodes=>nodes.length>0&&nodes.every(n=>{const r=document.createRange();r.selectNodeContents(n);return r.getClientRects().length===1&&r.getBoundingClientRect().width<=n.getBoundingClientRect().width+1}));
 await expect.poll(currencyFits).toBe(true);
 await page.screenshot({path:testInfo.outputPath('ui-facility-expansion-desktop.png'),animations:'disabled',fullPage:true});
 await page.setViewportSize({width:390,height:844});
 await expect.poll(currencyFits).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.screenshot({path:testInfo.outputPath('ui-facility-expansion-mobile.png'),animations:'disabled',fullPage:true});
 await page.setViewportSize({width:1440,height:900});
 await page.getByRole('button',{name:'User Journeys',exact:true}).click();
 await expect(page.getByRole('heading',{name:'IT administrator — on-premise recovery readiness'})).toHaveCount(0);
 await page.getByRole('button',{name:/Review operating performance/}).click();
 await expect(page.locator('[data-tour="tower-operations"]')).toHaveClass(/journey-highlight/);
 await page.getByRole('button',{name:'Next step',exact:true}).click();
 await expect(page.locator('[data-tour="tower-sync"]')).toHaveClass(/journey-highlight/);
 await page.getByRole('button',{name:'Next step',exact:true}).click();
 await expect(page.locator('[data-tour="tower-expansion"]')).toHaveClass(/journey-highlight/);
 await page.getByRole('button',{name:'Exit guide'}).click();

 await page.getByRole('button',{name:'Evidence',exact:true}).click();
 await page.getByLabel('Demo evidence text').fill('Playwright synthetic document '+Date.now());
 await page.getByRole('button',{name:'Save evidence'}).click();
 await expect(page.getByRole('status')).toContainText('Evidence captured');
 await page.getByRole('button',{name:'Sign out'}).click();await expect(page.getByRole('button',{name:'Sign in'})).toBeVisible();
 const revoked=await page.request.get('http://localhost:3001/api/v1/sites',{headers:{Authorization:'Bearer '+token}});expect(revoked.status()).toBe(401);
});
