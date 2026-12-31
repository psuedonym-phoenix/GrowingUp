'use strict'
const {parentPort,workerData}=require('node:worker_threads')
const {render}=require('./movie')
const {root,folder,timeline,settings,size}=workerData
render(root,folder,timeline,settings,()=>{},size,event=>parentPort.postMessage(event))
 .then(file=>parentPort.postMessage({type:'done',file}))
 .catch(error=>parentPort.postMessage({type:'error',error:error.message}))
