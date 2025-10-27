import http from 'k6/http';
import { check, sleep } from 'k6';
 
// Load Test Configuration
export const options = {
    stages: [
      { duration: '30s', target: 20 },   // Ramp to 20 users
      { duration: '40s', target: 50 },   // Ramp to 50 users
      { duration: '120s', target: 100 },  // Ramp to 100 users
      { duration: '150s', target: 150 },  // Ramp to 150 users
      { duration: '180s', target: 200 },  // Ramp to 200 users
    ],
  };
 
const BASE_URL = 'https://www.dutyfreesmoke.com';
 
// ***** 1) LOGIN API *****
function login() {
  const payload = JSON.stringify({
    jsonrpc: "2.0",
    method: "call",
    id: 10,
    params: {
      login: "common@dutyfree.com",
      password: "1589"
    }
  });
 
  let res = http.post(`${BASE_URL}/duty/login/authenticate`, payload, {
    headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      }
  });
 
  check(res, {
    'Login API Status is 200': (r) => r.status === 200,
    'Login Contains Result': (r) => r.body && r.body.includes("jsonrpc")
  });
 
  return res;
}
 
// ***** 2) SIGNUP API *****
function signup() {
  const payload = JSON.stringify({
    jsonrpc: "2.0",
    method: "call",
    id: 7,
    params: {
      login: `user${Math.random()}@test.com`,
      name: "testuser",
      password: "1589",
      confirm_password: "1589"
    }
  });
 
  http.post(`${BASE_URL}/duty/signup/authenticate`, payload, {
    headers: { 'Content-Type': 'application/json' }
  });
}
 
// ***** 3) ADD TO CART API *****
function addToCart() {
  const payload = JSON.stringify({
    jsonrpc: "2.0",
    method: "call",
    id: 13,
    params: {
      product_id: 2014,
      add_qty: 1,
      display: true
    }
  });
 
  http.post(`${BASE_URL}/shop/cart/update_json`, payload, {
    headers: { 'Content-Type': 'application/json' }
  });
}
 
// ***** 4) HOME PAGE DATA API’s *****
function homeAPIs() {
  http.post(`${BASE_URL}/customer_reviews`, JSON.stringify({
    jsonrpc: "2.0", method: "call", id: 2, params: {}
  }), { headers: { 'Content-Type': 'application/json' } });
 
  http.post(`${BASE_URL}/blog_template`, JSON.stringify({
    jsonrpc: "2.0", method: "call", id: 3, params: { collection_list: ["1"] }
  }), { headers: { 'Content-Type': 'application/json' } });
 
  http.post(`${BASE_URL}/top_seller_template`, JSON.stringify({
    jsonrpc: "2.0", method: "call", id: 4, params: { collection_list: ["1"] }
  }), { headers: { 'Content-Type': 'application/json' } });
 
  http.post(`${BASE_URL}/product_public_category_template`, JSON.stringify({
    jsonrpc: "2.0", method: "call", id: 5, params: { collection_list: ["1"] }
  }), { headers: { 'Content-Type': 'application/json' } });
}
 
// ***** MAIN TEST LOOP *****
export default function () {
  login();
//   signup();
//   addToCart();
//   homeAPIs();
//   sleep(1);
}