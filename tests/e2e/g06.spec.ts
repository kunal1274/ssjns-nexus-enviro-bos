import {test,expect} from '@playwright/test';
test('monitoring guided journey distinguishes absent data and records quarantined samples',async({page})=>{
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill('maker@ayush-demo.invalid');
 await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);
 await page.getByRole('button',{name:'Sign in'}).click();
 await page.getByRole('button',{name:'User Journeys',exact:true}).click();
 await page.getByRole('button',{name:/Open the monitoring overview/}).click();
 await expect(page.locator('[data-tour="telemetry-overview"]')).toHaveClass(/journey-highlight/);
 await expect(page.locator('[data-tour="telemetry-points"]')).toContainText('MISSING SAMPLE');
 await expect(page.locator('[data-tour="telemetry-points"]')).toContainText('CALIBRATION EXPIRED');
 await expect(page.locator('[data-tour="telemetry-equipment"]')).toContainText('Physical operating state unknown');
 await page.getByLabel('Monitoring point',{exact:true}).selectOption('ayush-demo-g06-stack-index');
 await page.getByLabel('Simulation scenario').selectOption('unit');
 await page.getByRole('button',{name:'Record simulated sample'}).click();
 await expect(page.getByRole('status')).toContainText('INVALID UNIT');
 await page.getByRole('button',{name:'Replay same event ID'}).click();
 await expect(page.getByRole('status')).toContainText('Duplicate safely replayed');
});
