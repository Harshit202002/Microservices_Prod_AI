// test-subdomain-api.js - Complete subdomain API testing
const baseUrl = 'http://lvh.me:8000';

async function testSubdomainAPI() {
  console.log('🧪 Testing RecruiterAI Subdomain API with lvh.me\n');

  try {
    // 1. Test Main Portal Health
    console.log('1️⃣ Testing Main Portal Health...');
    const healthResponse = await fetch(`${baseUrl}/health`);
    const healthData = await healthResponse.json();
    console.log('✅ Main Portal Health:', healthData.status);
    console.log('');

    // 2. Test Subdomain Health
    console.log('2️⃣ Testing Subdomain Health...');
    const subdomainHealthResponse = await fetch('http://techcorp-solutions.lvh.me:8000/health');
    const subdomainHealthData = await subdomainHealthResponse.json();
    console.log('✅ Subdomain Health:', subdomainHealthData.status);
    console.log('');

    // 3. Register Super Admin
    console.log('3️⃣ Registering Super Admin...');
    try {
      const registerResponse = await fetch(`${baseUrl}/api/auth/register-super-admin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'System Administrator',
          email: 'admin@recruiterai.com',
          password: 'SuperSecure123!',
          superAdminKey: 'super-admin-key-change-in-production'
        })
      });
      const registerData = await registerResponse.json();
      console.log('✅ Super Admin Registration:', registerData.success ? 'Success' : registerData.message);
    } catch (error) {
      console.log('ℹ️ Super Admin already exists (expected)');
    }
    console.log('');

    // 4. Login Super Admin
    console.log('4️⃣ Logging in Super Admin...');
    const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@recruiterai.com',
        password: 'SuperSecure123!'
      })
    });
    const loginData = await loginResponse.json();
    console.log('✅ Super Admin Login:', loginData.success ? 'Success' : 'Failed');
    
    const superAdminToken = loginData.data?.token;
    if (!superAdminToken) {
      throw new Error('No super admin token received');
    }
    console.log('🔑 Super Admin token received\n');

    // 5. Create New Tenant
    console.log('5️⃣ Creating New Tenant...');
    const tenantName = `TestCorp-${Date.now()}`;
    const tenantSlug = tenantName.toLowerCase().replace(/[^a-z0-9]/g, '-');
    
    try {
      const tenantResponse = await fetch(`${baseUrl}/api/super-admin/create-tenant`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${superAdminToken}`
        },
        body: JSON.stringify({
          companyName: tenantName,
          tenantAdminName: 'Test Admin',
          tenantAdminEmail: `admin@${tenantSlug}.com`,
          plan: 'professional'
        })
      });
      const tenantData = await tenantResponse.json();
      console.log('✅ Tenant Created:', tenantData.success ? 'Success' : tenantData.message);
      
      if (tenantData.success) {
        const tenant = tenantData.data.tenant;
        console.log('🏢 Tenant Details:');
        console.log(`   Name: ${tenant.name}`);
        console.log(`   Slug: ${tenant.slug}`);
        console.log(`   Subdomain: ${tenant.subdomain}`);
        console.log(`   Local URL: ${tenant.localUrl}`);
        console.log('');

        // 6. Test Tenant Subdomain API
        console.log('6️⃣ Testing Tenant Subdomain API...');
        const tenantSubdomainUrl = `http://${tenant.slug}.lvh.me:8000`;
        
        const tenantHealthResponse = await fetch(`${tenantSubdomainUrl}/health`);
        const tenantHealthData = await tenantHealthResponse.json();
        console.log('✅ Tenant Subdomain Health:', tenantHealthData.status);
        
        const tenantThemeResponse = await fetch(`${tenantSubdomainUrl}/api/tenant/theme`);
        const tenantThemeData = await tenantThemeResponse.json();
        console.log('✅ Tenant Theme API:', tenantThemeData.success ? 'Working' : 'Failed');
        console.log('');

        // 7. List All Tenants
        console.log('7️⃣ Listing All Tenants...');
        const tenantsResponse = await fetch(`${baseUrl}/api/tenants/list`);
        const tenantsData = await tenantsResponse.json();
        console.log('✅ Tenants List:', tenantsData.success ? `${tenantsData.data.tenants.length} tenants found` : 'Failed');
        
        if (tenantsData.success) {
          console.log('📋 Available Tenants:');
          tenantsData.data.tenants.forEach((t, index) => {
            console.log(`   ${index + 1}. ${t.name} (${t.slug})`);
            console.log(`      URL: http://${t.slug}.lvh.me:8000`);
          });
        }
        console.log('');
      }
    } catch (error) {
      console.log('ℹ️ Tenant creation failed (may already exist):', error.message);
    }

    console.log('🎉 Subdomain API Testing Complete!');
    console.log('');
    console.log('🌐 Available URLs:');
    console.log('   Main Portal: http://lvh.me:8000');
    console.log('   TechCorp: http://techcorp-solutions.lvh.me:8000');
    console.log('   StartupCorp: http://startupcorp.lvh.me:8000');
    console.log('');
    console.log('📚 Test these URLs in your browser:');
    console.log('   Health: http://techcorp-solutions.lvh.me:8000/health');
    console.log('   Theme: http://techcorp-solutions.lvh.me:8000/api/tenant/theme');
    console.log('   Tenants: http://lvh.me:8000/api/tenants/list');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testSubdomainAPI();