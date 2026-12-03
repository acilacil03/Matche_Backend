// Automated API Integration Test Suite for MATCHÉ Backend
const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';

async function runTests() {
  console.log('🧪 Starting Automated API Tests for MATCHÉ Backend...\n');
  let passed = 0;
  let failed = 0;

  const assert = (condition, message) => {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  };

  try {
    // 1. Test Root & Healthcheck
    console.log('1. Testing Root & Healthcheck Endpoints...');
    const rootRes = await fetch(`${BASE_URL}/`);
    const rootJson = await rootRes.json();
    assert(rootRes.status === 200, 'Root status is 200');
    assert(rootJson.success === true, 'Root success is true');

    const healthRes = await fetch(`${BASE_URL}/api/health`);
    const healthJson = await healthRes.json();
    assert(healthRes.status === 200, 'Healthcheck status is 200');
    assert(healthJson.database === 'connected', 'Database reports connected');

    // 2. Test Admin Login (supports both @gmail.com and @matche.com)
    console.log('\n2. Testing Admin Login...');
    const adminLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@gmail.com',
        password: 'Admin@Matche2026',
      }),
    });
    const adminLoginJson = await adminLoginRes.json();
    assert(adminLoginRes.status === 200, 'Admin login status is 200');
    assert(Boolean(adminLoginJson.data?.token), 'Admin JWT token received');
    assert(adminLoginJson.data?.user?.role === 'admin', 'User role is admin');
    const adminToken = adminLoginJson.data?.token;

    // Test Admin Alias @matche.com
    const adminAliasRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@matche.com',
        password: 'Admin@Matche2026',
      }),
    });
    assert(adminAliasRes.status === 200, 'Admin alias login (admin@matche.com) status is 200');

    // 3. Test Customer Login (supports both @gmail.com and @matche.com)
    console.log('\n3. Testing Customer Login...');
    const customerLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'customer@gmail.com',
        password: 'Customer@Matche2026',
      }),
    });
    const customerLoginJson = await customerLoginRes.json();
    assert(customerLoginRes.status === 200, 'Customer login status is 200');
    assert(customerLoginJson.data?.user?.role === 'customer', 'User role is customer');
    const customerToken = customerLoginJson.data?.token;

    // Test Customer Alias @matche.com
    const customerAliasRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'customer@matche.com',
        password: 'Customer@Matche2026',
      }),
    });
    assert(customerAliasRes.status === 200, 'Customer alias login (customer@matche.com) status is 200');

    // 4. Test Customer Registration, Duplicate Check, & Bcrypt Login
    console.log('\n4. Testing New Customer Registration & Security...');
    const testEmail = `newuser_${Date.now()}@example.com`;
    const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'New Tester',
        email: testEmail,
        password: 'password123',
        confirmPassword: 'password123',
        role: 'admin',
      }),
    });
    const regJson = await regRes.json();
    assert(regRes.status === 201, 'Registration status is 201 Created');
    assert(regJson.data?.user?.role === 'customer', 'Registered user default role is forced to customer');
    assert(!regJson.data?.user?.password, 'Registration response never exposes password');

    const dupRegRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Duplicate Tester',
        email: testEmail,
        password: 'password123',
      }),
    });
    assert(dupRegRes.status === 409, 'Duplicate email registration returns 409 Conflict');

    const wrongPassRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: 'customer123',
      }),
    });
    assert(wrongPassRes.status === 401, 'Registered user cannot log in with default demo password (401)');

    const rightPassRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: 'password123',
      }),
    });
    assert(rightPassRes.status === 200, 'Registered user logs in successfully with real password (200)');

    // 5. Test Auth /me with Token
    console.log('\n5. Testing GET /api/auth/me...');
    const meRes = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    const meJson = await meRes.json();
    assert(meRes.status === 200, 'GET /api/auth/me returns 200');
    assert(meJson.data?.email === 'customer@gmail.com' || meJson.data?.email === 'customer@matche.com', 'Returns correct customer email');

    // 6. Test Role Restriction (Customer accessing /api/users should be 403)
    console.log('\n6. Testing Role Guard (Customer forbidden on /api/users)...');
    const forbiddenRes = await fetch(`${BASE_URL}/api/users`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert(forbiddenRes.status === 403, 'Customer gets 403 Forbidden on /api/users');

    // 7. Test Admin accessing /api/users
    console.log('\n7. Testing Admin accessing /api/users...');
    const usersRes = await fetch(`${BASE_URL}/api/users`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const usersJson = await usersRes.json();
    assert(usersRes.status === 200, 'Admin gets 200 OK on /api/users');
    assert(Array.isArray(usersJson.data), 'Returns array of users');
    assert(usersJson.data.every((u) => !u.password), 'Passwords are NEVER exposed');

    // 8. Test Categories CRUD
    console.log('\n8. Testing Categories CRUD...');
    const getCatRes = await fetch(`${BASE_URL}/api/categories`);
    const getCatJson = await getCatRes.json();
    assert(getCatRes.status === 200, 'GET /api/categories returns 200');
    assert(getCatJson.data.length > 0, 'Categories exist in DB');

    // Admin creates category
    const createCatRes = await fetch(`${BASE_URL}/api/categories`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'Seasonal Matcha Specials',
        description: 'Menu terbatas musim gugur',
      }),
    });
    const createCatJson = await createCatRes.json();
    assert(createCatRes.status === 201, 'Admin can create category (201)');
    const createdCatId = createCatJson.data?.id;

    // Admin updates category & gets detail
    const getCatDetailRes = await fetch(`${BASE_URL}/api/categories/${createdCatId}`);
    assert(getCatDetailRes.status === 200, 'GET /api/categories/:id returns 200');

    const updateCatRes = await fetch(`${BASE_URL}/api/categories/${createdCatId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'Seasonal Matcha Updated',
        description: 'Menu terbatas musim gugur terupdate',
      }),
    });
    const updateCatJson = await updateCatRes.json();
    assert(updateCatRes.status === 200, 'Admin can update category (200)');
    assert(updateCatJson.data?.name === 'Seasonal Matcha Updated', 'Category name updated in DB');

    // Customer trying to create category (Forbidden)
    const custCreateCat = await fetch(`${BASE_URL}/api/categories`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({ name: 'Hacked Category' }),
    });
    assert(custCreateCat.status === 403, 'Customer cannot create category (403)');

    // 9. Test Products CRUD
    console.log('\n9. Testing Products CRUD...');
    const getProdRes = await fetch(`${BASE_URL}/api/products`);
    const getProdJson = await getProdRes.json();
    assert(getProdRes.status === 200, 'GET /api/products returns 200');
    assert(getProdJson.data.length > 0, 'Products list is populated');

    // Admin creates product
    const createProdRes = await fetch(`${BASE_URL}/api/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        category_id: createdCatId,
        name: 'Sakura Matcha Latte Test',
        description: 'Campuran bunga sakura dan bubuk matcha',
        price: 36000,
      }),
    });
    const createProdJson = await createProdRes.json();
    assert(createProdRes.status === 201, 'Admin can create product (201)');
    const createdProdId = createProdJson.data?.id;

    // Admin updates product & gets detail
    const getProdDetailRes = await fetch(`${BASE_URL}/api/products/${createdProdId}`);
    assert(getProdDetailRes.status === 200, 'GET /api/products/:id returns 200');

    const updateProdRes = await fetch(`${BASE_URL}/api/products/${createdProdId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'Sakura Matcha Latte Updated',
        price: 36000,
      }),
    });
    const updateProdJson = await updateProdRes.json();
    assert(updateProdRes.status === 200, 'Admin can update product (200)');
    assert(updateProdJson.data?.name === 'Sakura Matcha Latte Updated', 'Product name updated in DB');

    // Invalid product price validation (422)
    const invalidProdRes = await fetch(`${BASE_URL}/api/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        category_id: createdCatId,
        name: 'Invalid Price Item',
        price: -5000,
      }),
    });
    assert(invalidProdRes.status === 422, 'Negative product price returns 422');

    // Customer creates product (Forbidden)
    const custCreateProd = await fetch(`${BASE_URL}/api/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        category_id: createdCatId,
        name: 'Hacked Drink',
        price: 1000,
      }),
    });
    assert(custCreateProd.status === 403, 'Customer cannot create product (403)');

    // 10. Test Checkout / Orders
    console.log('\n10. Testing Order Creation (Checkout)...');
    const orderRes = await fetch(`${BASE_URL}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        items: [
          { product_id: createdProdId, quantity: 2 },
          { product_id: 1, quantity: 1 },
        ],
        payment_method: 'qris',
        shipping_address: 'Meja 07, MATCHÉ Cafe & Dine',
      }),
    });
    const orderJson = await orderRes.json();
    assert(orderRes.status === 201, 'Customer order creation returns 201');
    assert(Boolean(orderJson.data?.order_number), 'Order number generated (e.g. MTC-...)');
    assert(orderJson.data?.items?.length === 2, 'Order details has 2 items');
    assert(parseFloat(orderJson.data?.total_price) === 36000 * 2 + 28000, 'Total price calculated server-side');
    const createdOrderId = orderJson.data?.id;

    // 11. Test Customer Order History & Security
    console.log('\n11. Testing Customer My Orders & Access Control...');
    const myOrdersRes = await fetch(`${BASE_URL}/api/orders/my`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    const myOrdersJson = await myOrdersRes.json();
    assert(myOrdersRes.status === 200, 'GET /api/orders/my returns 200');
    assert(myOrdersJson.data.some((o) => o.id === createdOrderId), 'Created order is in customer history');

    // Customer trying to change status (Forbidden)
    const custUpdateStatus = await fetch(`${BASE_URL}/api/orders/${createdOrderId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({ order_status: 'completed' }),
    });
    assert(custUpdateStatus.status === 403, 'Customer cannot change order status (403)');

    // Admin changes status & views order detail / all orders
    console.log('\n12. Testing Admin Orders & Update Status...');
    const allOrdersRes = await fetch(`${BASE_URL}/api/orders`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(allOrdersRes.status === 200, 'Admin GET /api/orders returns 200');

    const orderDetailRes = await fetch(`${BASE_URL}/api/orders/${createdOrderId}`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert(orderDetailRes.status === 200, 'Customer GET /api/orders/:id returns 200 for own order');

    const adminUpdateStatus = await fetch(`${BASE_URL}/api/orders/${createdOrderId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        order_status: 'processing',
        payment_status: 'paid',
      }),
    });
    const adminUpdateJson = await adminUpdateStatus.json();
    assert(adminUpdateStatus.status === 200, 'Admin can update order status (200)');
    assert(adminUpdateJson.data?.order_status === 'processing', 'Status updated to processing');
    assert(adminUpdateJson.data?.payment_status === 'paid', 'Payment status updated to paid');

    // 13. Test Category Delete Guard (Cannot delete category with products)
    console.log('\n13. Testing Category Deletion Guard...');
    const delCatFail = await fetch(`${BASE_URL}/api/categories/${createdCatId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(delCatFail.status === 400, 'Category with products returns 400 error when deletion attempted');

    // Clean up created product
    const delProd = await fetch(`${BASE_URL}/api/products/${createdProdId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(delProd.status === 200, 'Product deleted successfully (200)');

    // Now delete empty category
    const delCatSuccess = await fetch(`${BASE_URL}/api/categories/${createdCatId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(delCatSuccess.status === 200, 'Empty category deleted successfully (200)');

    // 14. Test Profile
    console.log('\n14. Testing Profile Management...');
    const getProf = await fetch(`${BASE_URL}/api/profile`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    const getProfJson = await getProf.json();
    assert(getProf.status === 200, 'GET /api/profile returns 200');
    assert(getProfJson.data?.email === 'customer@gmail.com' || getProfJson.data?.email === 'customer@matche.com', 'Profile data is correct');

    const updateProfRes = await fetch(`${BASE_URL}/api/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({ name: getProfJson.data?.name }),
    });
    assert(updateProfRes.status === 200, 'PUT /api/profile returns 200');

    console.log(`\n========================================`);
    console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error('Fatal Test Error:', error);
    process.exitCode = 1;
  }
}

runTests();
