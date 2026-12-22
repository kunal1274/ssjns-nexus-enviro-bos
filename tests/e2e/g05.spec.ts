import {test,expect} from '@playwright/test';
test('MCP guided discovery and live project budget with source references',async({page})=>{
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill('maker@ayush-demo.invalid');
 await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);
 await page.getByRole('button',{name:'Sign in'}).click();
 await page.getByRole('button',{name:'User Journeys',exact:true}).click();
 await page.getByRole('button',{name:/Connect to MCP/}).click();
 await expect(page.locator('[data-tour="mcp-connect"]')).toHaveClass(/journey-highlight/);
 await page.getByRole('button',{name:'Connect & discover tools'}).click();
 await expect(page.getByText('13 accessible tools')).toBeVisible();
 await page.getByRole('button',{name:/get project budget summary/}).click();
 await page.getByLabel('projectId',{exact:true}).selectOption('ayush-demo-demo-expansion');
 await page.getByRole('button',{name:'Run selected tool'}).click();
 await expect(page.locator('[data-tour="mcp-result"]')).toContainText('40000000.00');
 await expect(page.locator('[data-tour="mcp-result"]')).toContainText('Execution');
 await page.getByText('Source IDs and audit trace').click();
 await expect(page.locator('[data-tour="mcp-result"]')).toContainText('ayush-demo-demo-expansion');
});
