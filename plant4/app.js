//aagrav
const cron = require('node-cron');
const Path = require('path');
var url = require('url');
const express = require('express');
const OAuth = require('oauth-1.0a');
const dotenv = require('dotenv');
const crypto = require('crypto');
const XLSX = require('xlsx');
const sql = require('mssql')


const {
	Client
} = require("basic-ftp")

const serverless = require('serverless-http');
var fs = require("fs");
var stringify = require('csv-stringify')
var unzipper = require('unzipper');
var StreamZip = require('node-stream-zip');
var csv = require("csvtojson");
const WooCommerceRestApi = require("@woocommerce/woocommerce-rest-api").default;

const wooapi = new WooCommerceRestApi({
	url: "https://offroadbelts.com/",
	consumerKey: "ck_4303fc0bf8d2353dfcd5033c104cf29d9af1ebef",
	consumerSecret: "cs_7528634899d22f594118c566b286f4220b43d11b",
	version: "wc/v3"
});



const {
	google
} = require('googleapis');
dotenv.config();

const port = process.env.PORT || 8080;
const scopes = ['https://www.googleapis.com/auth/calendar'];


const _ = require('lodash');
const qs = require('qs');
const EasyPost = require('@easypost/api');
const api = new EasyPost(process.env.EASYPOST_API_KEY);
const esi = new EasyPost(process.env.EASYPOST_ESI_KEY);

//Mongo Setup
const mongoose = require('mongoose');
const uri = "mongodb+srv://aagrav:Empire123!@aagrav-io.dq4al.mongodb.net/aagrav-io-prod?retryWrites=true&w=majority"
var models = require("./mongodb/schemas");
var customers = [
{
	accountid: '827395',
	consumerkey: 'ab0374c356c26d48a76f9d2ccc6729662abb09f88e769730250fba23e3d7976e',
	consumersecret: 'c240393167ec4ac4be93727d45b7b43d3eb0ddf23614a583459e1920fdca5bd2',
	tokenid: 'c8d08d5cf9b08684ee7b61035b2467fd8a00e81d3d3b42f59219c347f1d01371', //'8b135b16a8f202219418d622f1178eb10a29af9333865763b655899d03e7bc30',
	tokensecret: 'bc4082bbc06d3be82422883d56469cb480fa2a2c03817f1df159ab215bb95914', //'887bc49a949cfe5ffd5e6af0e7a4557a1385b88675032a9c7e7bf834f4d659ae',
	name: 'CP',
	restleturl: 'https://827395.restlets.api.netsuite.com/app/site/hosting/restlet.nl?script=2757&deploy=1'
},
{
	accountid: '7920724',
	consumerkey: 'd04ff89a2e5bb233ac433f11dffc1db01725ef659399ec0ce56f43c63dab804b',
	consumersecret: '0486632512372f6d87821ea675f37abeef8e3ae7138fe82011404e4d924a0546',
	tokenid: '936e784c6959ea4e4270b239d5270bdb3a1c5613796d374a240075c4aa3938f1',
	tokensecret: '01d5137b7f434432cce4ebe4106a04931f4b23b33830cb18636f21b679f50eb8',
	name: 'ORB',
	restleturl: 'https://7920724.restlets.api.netsuite.com/app/site/hosting/restlet.nl?script=1078&deploy=1'
}
];

const method = 'POST';
const cors = require('cors');
const { log } = require('console');
var token = {
	public: "tokenId",
	secret: "tokenSecret"
}
var consumer = {
	public: "consumerKey",
	secret: "consumerSecret"
}
var oauth, request_data, restleturl, authorization, header;

const app = express();

app.use(express.urlencoded({
	extended: true
}));
app.use(express.json());
app.use(cors({
	origin: "*"
}));
// OAuth 2 configuration
const oauth2Client = new google.auth.OAuth2(
	process.env.CLIENT_ID,
	process.env.CLIENT_SECRET,
	process.env.REDIRECT_URL
);
const calendar = google.calendar({
	version: 'v3',
	auth: oauth2Client
});

app.get('/', (req, res) => {
	orbRecurring();
});
app.get('/auth', (req, res) => {

	const url = oauth2Client.generateAuthUrl({
		access_type: 'offline',
		scope: scopes
	});
	res.redirect(url);
});
app.get("/auth/redirect", async (req, res) => {

	const {
		tokens
	} = await oauth2Client.getToken(req.query.code);
	oauth2Client.setCredentials(tokens);
	res.send('Authentication successful! Please return to Netsuite and close this window.');
}

);
app.listen(8080, () => {
	console.log(`Listening on: 8080`);
	cpRecurring();
	cron.schedule('*/30 * * * *', () => {

		console.log('Running task every 30 min');
		console.log('Initialize cpRecurring');
		cpRecurring();

	});

});


function getFormattedDate(date) {
	var year = date.getFullYear();

	var month = (1 + date.getMonth()).toString();
	month = month.length > 1 ? month : '0' + month;

	var day = date.getDate().toString();
	day = day.length > 1 ? day : '0' + day;

	return month + '/' + day + '/' + year;
}

function formatDateForSQL(date) {
    var year = date.getFullYear();
    var month = (1 + date.getMonth()).toString();
    month = month.length > 1 ? month : '0' + month;
    var day = date.getDate().toString();
    day = day.length > 1 ? day : '0' + day;
    return month + '/' + day + '/' + year;
}

async function cpRecurring() {
	try {
		// make sure that any items are correctly URL encoded in the connection string
		const axios = require('axios');
		let data = JSON.stringify({
			"module": "../common/workorder",
			"command": "getClosedWO",
			"data": {}
		});

		let config = {
			method: 'post',
			maxBodyLength: Infinity,
			url: 'https://l9r1yilfwa.execute-api.us-east-1.amazonaws.com/prod/api/ns/827395',
			headers: {
				'Content-Type': 'application/json'
			},
			data: data
		};

		axios.request(config)
			.then((response) => {
				var payload = response.data.data;
				var orders = payload.orders;

				console.log("=== NETSUITE ORDERS DEBUG ===");
				console.log("Total orders from NetSuite:", orders.length);
				if (orders.length > 0) {
					console.log("First order from NetSuite:", JSON.stringify(orders[0], null, 2));
				}
				console.log("=== END NETSUITE DEBUG ===");

				// Calculate universal date range - FULL BACKLOG
				const today = new Date();
				const backlogStart = new Date('2025-04-01'); // Start from April 1st to catch all NetSuite orders

				const start = formatDateForSQL(backlogStart);
				const end = formatDateForSQL(today);
				
				console.log("=== UNIVERSAL DATE RANGE ===");
				console.log("Using universal date range:", start, "to", end);
				console.log("=== END DATE DEBUG ===");

				const sqlConfig = {
					user: 'KFBatchView',
					password: '6o_pZ7piphrTJF!s',
					database: 'Genbatch',
					server: "192.168.10.217",
					pool: {
						max: 10,
						min: 0,
						idleTimeoutMillis: 30000
					},
					options: {
						trustServerCertificate: true,
						encrypt: false
					}
				}

				// Create new connection pool
				sql.connect(sqlConfig).then(pool => {
					console.log("=== SQL CONNECTION SUCCESS ===");
					
					return pool.request().query(`
						/* Universal Date Range */
						Declare @StartDateReport datetime = '` + start + `';
						Declare @EndDateReport datetime = '` + end + ` 11:59:59 PM';
						
						use history  -- Plant 4 uses 'history' database
						SELECT B.WorkCenter As WorkCenter, BD.IngName, 
							SUM(BD.IngADJActual) AS ADJActual,
							BD.IngType AS Type
						FROM   tblBatchDetails AS BD 
						INNER JOIN tblBatch AS B ON BD.BatchIDNumber = B.BatchIDNumber
						WHERE  (B.DischargeTime BETWEEN @StartDateReport AND @EndDateReport)
							AND (BD.IngType BETWEEN 10 AND 89) 
							AND B.WorkCenter IS NOT NULL 
							AND B.WorkCenter != '?'
							AND BD.IngName IS NOT NULL
							AND BD.IngName != ''
							AND LOWER(LTRIM(RTRIM(BD.IngName))) NOT IN ('water', 'color water')
						GROUP BY BD.IngName, BD.IngType, B.WorkCenter
						ORDER BY B.WorkCenter, BD.IngName
					`).then(result => {
						console.log("=== SQL QUERY EXECUTED SUCCESSFULLY ===");
						results = result.recordsets[0];
						var matched = [];
						
						for (var i = 0; i < orders.length; i++) {
							var order = orders[i];
							var workcenter = order.workcenter;

							var eagenout = results.filter(x => { return x.WorkCenter == workcenter });
							if (eagenout.length > 0) {
								order["items"] = [];
								for (var x = 0; x < eagenout.length; x++) {			
									var row = eagenout[x];
									var item = {};
									item["name"] = row["IngName"];
									item["qty"] = row["ADJActual"];
									order["items"].push(item);
								}
								matched.push(order);
							}
						}
						
						console.log(matched.length);
						console.log("=== SQL RESULTS DEBUG ===");
						console.log("Number of matched orders:", matched.length);
						if (matched.length > 0) {
							console.log("First matched order:", JSON.stringify(matched[0], null, 2));
						}
						console.log("=== END SQL DEBUG ===");
						
						// IMPORTANT: Close the connection pool before processing
						pool.close().then(() => {
							console.log("=== SQL CONNECTION CLOSED ===");
						});
						
						if (matched.length > 0) {
							console.log("Processing " + matched.length + " work orders in batches of 1");
							const batchSize = 1;

							let totalProcessed = 0;
							let successfulBatches = 0;
							let failedBatches = 0;
							let totalBatches = Math.ceil(matched.length / batchSize);
							
							console.log("=== PROCESSING SUMMARY INITIALIZED ===");
							console.log("Total work orders to process:", matched.length);
							console.log("Total batches to process:", totalBatches);
							console.log("=== BEGIN PROCESSING ===");

							for (let i = 0; i < matched.length; i += batchSize) {
								const batch = matched.slice(i, i + batchSize);
								console.log("Processing batch " + (Math.floor(i / batchSize) + 1) + " with " + batch.length + " work orders");

								batch.forEach(workOrder => {
									workOrder.plantId = "plant4";
								});

								let data = JSON.stringify({
									"module": "../common/workorder",
									"command": "updateClosedWO",
									"data": {
										workorders: batch
									}
								});

								console.log("=== BATCH DATA BEING SENT ===");
								console.log("Batch size:", batch.length);
								console.log("First work order:", JSON.stringify(batch[0], null, 2));
								console.log("=== END DEBUG ===");

								let config = {
									method: 'post',
									maxBodyLength: Infinity,
									url: 'https://l9r1yilfwa.execute-api.us-east-1.amazonaws.com/prod/api/ns/827395',
									headers: {
										'Content-Type': 'application/json'
									},
									data: data
								};
								
								console.log("=== SENDING THIS DATA TO NETSUITE ===");
								console.log(JSON.stringify(batch, null, 2));
								console.log("=== END DATA ===");
								
								try {
									axios.request(config).then(() => {
										successfulBatches++;
										totalProcessed += batch.length;
										console.log("Batch completed successfully - Batch", (Math.floor(i / batchSize) + 1), "of", totalBatches);
										
										// Final summary when all batches are done
										if (successfulBatches + failedBatches === totalBatches) {
											console.log("=== FINAL PROCESSING SUMMARY ===");
											console.log("Total work orders processed:", totalProcessed);
											console.log("Successful batches:", successfulBatches);
											console.log("Failed batches:", failedBatches);
											console.log("Success rate:", Math.round((successfulBatches / totalBatches) * 100) + "%");
											console.log("=== END SUMMARY ===");
										}
									}).catch((error) => {
										failedBatches++;
										console.log("=== NETSUITE API ERROR ===");
										console.log("NetSuite API Error:", error.response?.data || error.message);
										console.log("HTTP Status:", error.response?.status);
										console.log("Failed batch", (Math.floor(i / batchSize) + 1), "of", totalBatches);
										console.log("Failed batch data:", JSON.stringify(batch, null, 2));
										console.log("=== END NETSUITE ERROR ===");
										
										// Final summary when all batches are done
										if (successfulBatches + failedBatches === totalBatches) {
											console.log("=== FINAL PROCESSING SUMMARY ===");
											console.log("Total work orders processed:", totalProcessed);
											console.log("Successful batches:", successfulBatches);
											console.log("Failed batches:", failedBatches);
											console.log("Success rate:", Math.round((successfulBatches / totalBatches) * 100) + "%");
											console.log("=== END SUMMARY ===");
										}
									});
								} catch (outerError) {
									console.log("Outer try-catch error:", outerError.message);
								}
							}
							return true;
						} else {
							return;
						}
					}).catch(err => {
						// Close pool on query error
						console.log("=== SQL QUERY ERROR ===");
						console.log("Error:", err);
						console.log("=== END SQL ERROR ===");
						pool.close().then(() => {
							console.log("=== SQL CONNECTION CLOSED (after error) ===");
						});
						throw err;
					});
				}).catch(err => {
					// Connection error - no pool to close
					console.log("=== SQL CONNECTION ERROR ===");
					console.log("Error:", err.message);
					console.log("Full error:", err);
					console.log("=== END SQL CONNECTION ERROR ===");
				});
			})
			.catch((error) => {
				console.log("=== NETSUITE API ERROR ===");
				console.log(error);
				console.log("=== END NETSUITE ERROR ===");
			});

	} catch (err) {
		console.log("=== TOP LEVEL ERROR ===");
		console.log("Error:", err.message);
		console.log("Full error:", err);
		console.log("=== END TOP LEVEL ERROR ===");
		return err;
	}
}

function orbRecurring() {
	const axios = require('axios');
	const now = new Date();
	const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
	var stores = [30837, 37714]
	var promiseArray = [];
	for (var i = 0; i < stores.length; i++) {
		var config = {
			method: 'get',
			maxBodyLength: Infinity,
			url: 'https://ssapi.shipstation.com/orders?orderDateStart=' + oneHourAgo + '&orderStatus=awaiting_shipment&sortBy=OrderDate&sortDir=ASC&store=' + stores[i],
			headers: {
				'Authorization': 'Basic YWVlNGZlMmZhMTYzNGNkODgyMTIzZWFlY2JkYjE5MDI6YWE1ZDI0MTgwOTYxNDRlN2FkNTc0MWUzNTA5MmI4OGU='
			}
		};
		promiseArray.push(axios.request(config));
	}

	Promise.all(promiseArray).then((responses) => {
		var orderArray = [];
		for (var i = 0; i < responses.length; i++) {
			orderArray = orderArray.concat(responses[i].data.orders);
		}
		console.log(orderArray.length);
		var csv = [];
		csv.push(["Customer ID", "PO Number", "Ship to Name", "Attn", "Company (Shipping)", "Address Line 1", "Address Line 2", "City (Shipping)", "State Code (Shipping)", "Zip (Shipping)", "Country", "SKU", "Quantity", "Freight Terms", "Shipping Method", "Packaging Instructions", "Description", "Item Note"])
		for (var i = 0; i < orderArray.length; i++) {
			var order = orderArray[i];
			var orderObj = {};
			orderObj["customerId"] = "1043";
			orderObj["poNumber"] = order.orderNumber;
			orderObj["shipToName"] = order.shipTo.name;
			orderObj["attn"] = "";
			orderObj["companyShipping"] = order.shipTo.company;
			orderObj["addrLine1"] = order.shipTo.street1;
			orderObj["addrLine2"] = order.shipTo.street2;
			orderObj["city"] = order.shipTo.city;
			orderObj["state"] = order.shipTo.state;
			orderObj["postalCode"] = order.shipTo.postalCode;
			orderObj["country"] = order.shipTo.country;
			for (var j = 0; j < order.items.length; j++) {
				var line = [];
				var lineObj = {};
				lineObj = {
					...orderObj
				};
				lineObj["sku"] = order.items[j].sku;
				lineObj["quantity"] = order.items[j].quantity;
				lineObj["freightTerms"] = "Prepaid and Charge";
				lineObj["shippingService"] = order.requestedShippingService;
				lineObj["packagingInstructions"] = "";
				lineObj["description"] = order.items[j].sku;
				lineObj["itemNote"] = "";
				line = Object.values(lineObj);
				if (!(lineObj.sku == "total-discount")) {
					csv.push(line);
				}

			}
		}
		var uid = crypto.randomUUID();
		const workSheet = XLSX.utils.aoa_to_sheet(csv);
		const workBook = XLSX.utils.book_new();
		XLSX.utils.book_append_sheet(workBook, workSheet, 'Sheet 1');
		XLSX.writeFile(workBook, '/mnt/fs/temp/orb-order-' + uid + '.xlsx');
		const client = new Client()
		client.ftp.verbose = true
		try {
			client.access({
				host: "72.46.181.157",
				port: "25229",
				user: "ddglobal_orb",
				password: "26Qp6zF&%{%9){Fp30b<",
				secure: true,
				secureOptions: {
					"rejectUnauthorized": false
				}
			}).then((response) => {
				console.log(response);
				client.uploadFrom('/mnt/fs/temp/orb-order-' + uid + '.csv', "orb-order-" + uid + ".csv").then((response) => {
					console.log("Upload", response);
					client.close()
					fs.unlink('/mnt/fs/temp/orb-order-' + uid + '.csv', (err) => {
						if (err) {
							console.error(err);
						}
						console.log('File deleted successfully');

					});

				});
			})

		} catch (err) {
			console.log(err)
		}
		
	})
		.catch((error) => {
			console.log(error);
		});
}
app.post('/create-event', async (req, res) => {
	var data = req.body;
	var event = {
		summary: data.so + ' - ' + data.customer,
		location: data.location,
		description: "Event scheduled: " + data.so + ' - ' + data.customer,
		start: {
			dateTime: data.starttime,
			timeZone: 'EST'
		},
		end: {
			dateTime: data.endtime,
			timeZone: 'EST'
		},
	};
	try {
		const result = await calendar.events.insert({
			calendarId: 'primary',
			auth: oauth2Client,
			resource: event
		});

		res.send({
			status: 200,
			message: 'Event created',
		});
	} catch (err) {
		console.log(err);
		res.send(err);
	}
});


function initRequest(accountid) {
	var cust = _.find(customers, {
		accountid: accountid
	});
	oauth = OAuth({
		consumer: consumer,
		signature_method: 'HMAC-SHA256',
		hash_function(base_string, key) {
			return crypto.createHmac('sha256', key).update(base_string).digest('base64');
		}
	})

	request_data = {
		url: cust.restleturl,
		method: method
	}

	restleturl = cust.restleturl;

	token.public = cust.tokenid;
	token.secret = cust.tokensecret;
	consumer.public = cust.consumerkey;
	consumer.secret = cust.consumersecret;
	authorization = oauth.authorize(request_data, token);
	header = oauth.toHeader(authorization);
	header.Authorization += ', realm="' + accountid + '"';
	header['content-type'] = 'application/json';
}


app.post('/api/ns/*', (req, res) => {
	var account = url.parse(req.url).pathname.split('/')[url.parse(req.url).pathname.split('/').length - 1];
	res.set('Access-Control-Allow-Origin', '*');
	var data = req.body;
	var axios = require('axios');
	initRequest(account);
	var config = {
		method: 'post',
		url: restleturl,
		headers: header,
		data: data
	};
	axios(config)
		.then(function (response) {
			res.send(response.data);
		})
		.catch(function (error) {
			res.send(error);
		});

});

app.post('/api/lg', (req, res) => {
	var axios = require('axios');
	var data = req.body;
	var config = {
		method: 'post',
		maxBodyLength: Infinity,
		url: 'https://my.labguru.com/api/v1/biocollections/Work%20Orders',
		headers: {
			'Content-Type': 'application/json'
		},
		data: data
	};
	axios.request(config)
		.then((response) => {
			console.log(JSON.stringify(response.data));
			res.send(response.data);
		})
		.catch((error) => {
			console.log(error);
			res.send(response.data);
		});
});
app.post('/api/lgstock/*', (req, res) => {
	var stockid = url.parse(req.url).pathname.split('/')[url.parse(req.url).pathname.split('/').length - 1];
	var axios = require('axios');
	var data = req.body;
	var config = {
		method: 'get',
		maxBodyLength: Infinity,
		url: 'https://my.labguru.com/api/v1/stocks/' + stockid,
		headers: {
			'Content-Type': 'application/json'
		},
		data: data
	};
	axios.request(config)
		.then((response) => {
			console.log(JSON.stringify(response.data));
			res.send(response.data);
		})
		.catch((error) => {
			console.log(error);
			res.send(response.data);
		});
});

app.post('/api/bandwidth/generatereport', async (req, res) => {
	var axios = require('axios');
	let data = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n\t<BillingReport>\n\t\t<Type>BDR</Type>\n\t\t<DateRange>\n\t\t   <StartDate>2025-03-01</StartDate>\n\t\t   <EndDate>2025-03-31</EndDate>\n\t\t</DateRange>\n\t</BillingReport>';

	let config = {
		method: 'post',
		maxBodyLength: Infinity,
		url: 'https://api.bandwidth.com/api/v2/accounts/5004968/billingreports',
		headers: {
			'Content-Type': 'application/xml',
			'Authorization': 'Basic ZTgxODZmNzQtOTgxZC00NWJmLWEyOTgtZjcxNjU5NDAwOWJmOklsMHZlVm8hcDIwMjQ=',
			'Cookie': 'JSESSIONID=B5872E2695B8434EA6B75914530B070B'
		},
		data: data
	};

	axios.request(config)
		.then((response) => {
			console.log(JSON.stringify(response.headers.location));
			res.send(response.headers.location);
		})
		.catch((error) => {
			console.log(error);
			res.send(error);
		});


});


app.post('/api/bandwidth/downloadfile', async (req, res) => {
	var data = req.body;
	var promises = [];
	promises.push(downloadFile(data.url + '/file'));
	Promise.all(promises).then(async () => {
		var s = unzipFile(res)
	});
});

app.post('/api/getOrders', async (req, res) => {
	const axios = require('axios');
	const now = new Date();
	const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
	var stores = [30837, 37714]
	var promiseArray = [];
	for (var i = 0; i < stores.length; i++) {
		var config = {
			method: 'get',
			maxBodyLength: Infinity,
			url: 'https://ssapi.shipstation.com/orders?orderDateStart=' + oneHourAgo + '&orderStatus=awaiting_shipment&sortBy=OrderDate&sortDir=ASC&store=' + stores[i],
			headers: {
				'Authorization': 'Basic YWVlNGZlMmZhMTYzNGNkODgyMTIzZWFlY2JkYjE5MDI6YWE1ZDI0MTgwOTYxNDRlN2FkNTc0MWUzNTA5MmI4OGU='
			}
		};
		promiseArray.push(axios.request(config));
	}

	Promise.all(promiseArray).then((responses) => {
		var orderArray = [];
		for (var i = 0; i < responses.length; i++) {
			orderArray = orderArray.concat(responses[i].data.orders);
		}
		console.log(orderArray.length);
		var csv = [];
		csv.push(["Customer ID", "PO Number", "Ship to Name", "Attn", "Company (Shipping)", "Address Line 1", "Address Line 2", "City (Shipping)", "State Code (Shipping)", "Zip (Shipping)", "Country", "SKU", "Quantity", "Freight Terms", "Shipping Method", "Packaging Instructions", "Description", "Item Note"])
		for (var i = 0; i < orderArray.length; i++) {
			var order = orderArray[i];
			var orderObj = {};
			orderObj["customerId"] = "1043";
			orderObj["poNumber"] = order.orderNumber;
			orderObj["shipToName"] = order.shipTo.name;
			orderObj["attn"] = "";
			orderObj["companyShipping"] = order.shipTo.company;
			orderObj["addrLine1"] = order.shipTo.street1;
			orderObj["addrLine2"] = order.shipTo.street2;
			orderObj["city"] = order.shipTo.city;
			orderObj["state"] = order.shipTo.state;
			orderObj["postalCode"] = order.shipTo.postalCode;
			orderObj["country"] = order.shipTo.country;
			for (var j = 0; j < order.items.length; j++) {
				var line = [];
				var lineObj = {};
				lineObj = {
					...orderObj
				};
				lineObj["sku"] = order.items[j].sku;
				lineObj["quantity"] = order.items[j].quantity;
				lineObj["freightTerms"] = "Prepaid and Charge";
				lineObj["shippingService"] = order.requestedShippingService;
				lineObj["packagingInstructions"] = "";
				lineObj["description"] = order.items[j].sku;
				lineObj["itemNote"] = "";
				line = Object.values(lineObj);
				if (!(lineObj.sku == "total-discount")) {
					csv.push(line);
				}

			}
		}
		var uid = crypto.randomUUID();
		const workSheet = XLSX.utils.aoa_to_sheet(csv);
		const workBook = XLSX.utils.book_new();
		XLSX.utils.book_append_sheet(workBook, workSheet, 'Sheet 1');
		XLSX.writeFile(workBook, '/mnt/fs/temp/orb-order-' + uid + '.xlsx');
		const client = new Client()
		client.ftp.verbose = true
		try {
			client.access({
				host: "72.46.181.157",
				port: "25229",
				user: "ddglobal_orb",
				password: "26Qp6zF&%{%9){Fp30b<",
				secure: true,
				secureOptions: {
					"rejectUnauthorized": false
				}
			}).then((response) => {
				console.log(response);
				client.uploadFrom('/mnt/fs/temp/orb-order-' + uid + '.csv', "orb-order-" + uid + ".csv").then((response) => {
					console.log("Upload", response);
					client.close()
					fs.unlink('/mnt/fs/temp/orb-order-' + uid + '.csv', (err) => {
						if (err) {
							console.error(err);
							res.send(err);
						}
						console.log('File deleted successfully');
						res.send("File saved");
					});

				});
			})

		} catch (err) {
			console.log(err)
		}
		
	})
		.catch((error) => {
			console.log(error);
		});
});

app.post('/api/csv/*', async (req, res) => {
	var data = req.body;
	var fileLoc = "./temp/" + data.url;
	var arrayObj = [
		'TOLL-FREE ORIGINATION',
		'WVO',
		'INTERSTATE',
		'INTRASTATE',
		'OUTBOUND TOLL-FREE',
	]

	var responseObj = {}
	var subaccount = url.parse(req.url).pathname.split('/')[url.parse(req.url).pathname.split('/').length - 1];
	const jsonArray = await csv({
		delimiter: "|"
	}).fromFile(fileLoc);
	console.log(jsonArray.length)
	var unique = jsonArray.map(x => {
		return x.CallType
	});

	console.log(unique);

	var output = unique.filter((element, index) => {
		return unique.indexOf(element) === index;
	});

	console.log(output);
	var accountArray = jsonArray.filter((x) => {
		return x.SubAccountID === subaccount
	});
	for (var i = 0; i < arrayObj.length; i++) {
		const initialValue = 0;
		var thisArray = accountArray.filter((x) => {
			return x.CallType == arrayObj[i]
		});
		const sumWithInitial = thisArray.reduce(
			(accumulator, currentValue) => accumulator + parseFloat(currentValue.Duration),
			initialValue,
		);
		responseObj[arrayObj[i]] = sumWithInitial / 60;
	}
	console.log(responseObj);

	res.send(responseObj);
});

function unzipFile(res) {
	var zip = new StreamZip({
		file: Path.resolve(__dirname, 'zip', 'code.zip'),
		storeEntries: true
	});

	zip.on('error', function (err) {
		console.error('[ERROR]', err);
	});

	zip.on('ready', function () {
		console.log('All entries read: ' + zip.entriesCount);
		res.send(fn);


		//console.log(zip.entries());
	});

	zip.on('extract', function () {
		console.log('Done unzipping');
		console.log(fn)
	});

	zip.on('close', function () {
		console.log('Done Zipping');
		return fn;
		//console.log(zip.entries());
	});

	zip.on('entry', function (entry) {
		var pathname = Path.resolve('./temp', entry.name);
		if (/\.\./.test(Path.relative('./temp', pathname))) {
			console.warn("[zip warn]: ignoring maliciously crafted paths in zip file:", entry.name);
			return;
		}

		if ('/' === entry.name[entry.name.length - 1]) {
			console.log('[DIR]', entry.name);
			return;
		}

		console.log('[FILE]', entry.name);
		fn = entry.name;
		zip.stream(entry.name, function (err, stream) {
			if (err) {
				console.error('Error:', err.toString());
				return;
			}

			stream.on('error', function (err) {
				console.log('[ERROR]', err);
				return;
			});

			// example: print contents to screen
			//stream.pipe(process.stdout);

			// example: save contents to file
			fs.mkdir(
				Path.dirname(pathname), {
				recursive: true
			},
				function (err) {
					stream.pipe(fs.createWriteStream(pathname));
				}
			);
		});
	});
}
async function downloadFile(loc) {
	var axios = require('axios');
	const path = Path.resolve(__dirname, 'zip', 'code.zip')

	// axios image download with response type "stream"
	const response = await axios({
		method: 'GET',
		url: loc,
		headers: {
			'Authorization': 'Basic ZTgxODZmNzQtOTgxZC00NWJmLWEyOTgtZjcxNjU5NDAwOWJmOklsMHZlVm8hcDIwMjQ=',
			'Cookie': 'JSESSIONID=B5872E2695B8434EA6B75914530B070B'
		},
		responseType: 'stream'
	})

	// pipe the result stream into a file on disc
	response.data.pipe(fs.createWriteStream(path))

	// return a promise and resolve when download finishes
	return new Promise((resolve, reject) => {
		response.data.on('end', () => {
			console.log("Completed")
			resolve()
		})

		response.data.on('error', () => {
			reject()
		})
	})

}

module.exports.handler = serverless(app);