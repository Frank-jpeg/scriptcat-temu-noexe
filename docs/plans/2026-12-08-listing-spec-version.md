# 上架规格提交修复计划

目标：保留杨总原脚本“完整商品详情模型作为提交模板”的基础行为。新增界面/便利功能只能在此基础上逐项做有证据的转换，不能丢弃平台提交要求的规格字段。

已核对真实商品 `46776891177` 的只读 `product/query`，并对照杨总下载器中的模板保存方式和 TEMU 官方编辑页前端构造代码：

- 查询返回 `productSkcList[0].productSkcSpecList`，包括无主规格时平台给的 `{parentSpecId:0,parentSpecName:"",specId:0,specName:"",unitSpecName:null}`。
- 提交字段叫 `productSkcReqs[0].mainProductSkuSpecReqs`。普通无主规格商品也须保留默认项；不能把它省掉。
- 查询 SKU 字段叫 `productSkuList[].productSkuSpecList`，提交到 `productSkuReqs[].productSkuSpecReqs`。每行按平台返回保留自己的真实 spec/parent spec ID。
- 杨总模板代码原样保存完整 `product/query` 返回值，本身不重建规格列表。

根因是 1.7.4 模板转换重建了 `productSkcReqs`，却遗漏了必需的主销售规格提交字段，并把 SKU 查询字段用于提交。接口返回过 `1000002 Main Sales Specification List cannot be empty`，另有 “Product SKU specification list cannot be empty”。

1.7.5 修复范围：`template-model.js` 为新模板生成正确提交字段，`buildListingSubmitModel` 仅在独立提交副本内迁移旧模板，并在发平台请求前验证主规格及每个 SKU 规格；本地原模板、图片处理、价格、草稿和发布模式保持原流程。面板规格摘要也读新的主规格字段。面板显示构建注入的 v1.7.5。

检查：离线真实字段回归、45 项隔离浏览器主流程模拟、28 项账本测试、上传/规格测试及全量脚本语法检查。模拟只调用草稿保存接口，平台请求为零。实店草稿重跑仍待用户安装后手动验证。
